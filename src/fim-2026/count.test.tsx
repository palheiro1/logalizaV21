// @vitest-environment-options {"url":"https://logaliza.vercel.app/fim-2026/"}
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { track } from "@vercel/analytics";
import { saveConsent } from "../lib/gameAnalytics";
import { recordQuizEvent } from "./count";
import { Quiz } from "./Quiz";
import { saveProgress } from "./storage";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));
vi.mock("../lib/supabase", () => ({
  supabaseUrl: "https://project.example",
  supabaseAnonKey: "common-public-key",
}));

const request = vi.fn();
const start = { type: "fim_start", duel: true } as const;
const complete = { type: "fim_complete", duel: true, score: 35 } as const;

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  history.replaceState({}, "", "/fim-2026/?jogar=1#reto=private");
  vi.stubGlobal("fetch", request.mockResolvedValue(undefined));
  window.gtag = vi.fn();
});
afterEach(() => {
  delete window.gtag;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.clear();
});

test("sends only the two anonymous increments before optional analytics consent", () => {
  recordQuizEvent(start);
  recordQuizEvent({ type: "fim_pause", question: 3 });
  recordQuizEvent(complete);
  expect(request.mock.calls).toEqual(
    ["start", "complete"].map((body) => [
      "https://project.example/functions/v1/fim-2026-count",
      {
        method: "POST",
        headers: {
          apikey: "common-public-key",
          Authorization: "Bearer common-public-key",
        },
        body,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        keepalive: true,
      },
    ])
  );
  expect(localStorage.length).toBe(0);
  expect(track).not.toHaveBeenCalled();
  expect(window.gtag).not.toHaveBeenCalled();
});

test("opt-in keeps detailed events separate and disabling statistics stops both", () => {
  saveConsent("granted");
  recordQuizEvent(start);
  expect(request).toHaveBeenCalledOnce();
  expect(track).toHaveBeenCalledWith("fim_start", { duel: true });
  expect(window.gtag).toHaveBeenCalledOnce();
  saveConsent("denied");
  recordQuizEvent(complete);
  expect(request).toHaveBeenCalledOnce();
  expect(track).toHaveBeenCalledOnce();
  expect(window.gtag).toHaveBeenCalledOnce();
});

test.each([{ doNotTrack: "1" }, { globalPrivacyControl: true }])(
  "honours browser privacy settings %j",
  (flags) => {
    saveConsent("granted");
    vi.stubGlobal("navigator", flags);
    recordQuizEvent(start);
    expect(request).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  }
);

test("never counts QA links, the integrated trial or guest review", () => {
  history.replaceState({}, "", "?utm_source=logaliza_qa&utm_medium=test");
  recordQuizEvent(start);
  history.replaceState({}, "", "/fim-2026/");
  vi.stubEnv("VITE_FIM_2026_STAGING", "1");
  recordQuizEvent(start);
  vi.stubEnv("VITE_FIM_2026_STAGING", "0");
  vi.stubEnv("VITE_FIM_2026_REVIEW", "1");
  recordQuizEvent(complete);
  expect(request).not.toHaveBeenCalled();
});

test("a guest can start offline, resume with an account and review without counting twice", () => {
  request.mockRejectedValueOnce(new Error("offline"));
  const guest = render(<Quiz hash="" autoStart onEvent={recordQuizEvent} />);
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /^A / }));
  guest.unmount();
  const resume = render(<Quiz hash="" autoStart onEvent={recordQuizEvent} />);
  fireEvent.click(screen.getByRole("button", { name: "Seguinte" }));
  fireEvent.click(screen.getByRole("button", { name: /^B / }));
  resume.unmount();
  saveProgress({ answers: Array(39).fill(1) }, "private-account");
  const account = render(
    <Quiz
      hash=""
      userId="private-account"
      autoStart
      onEvent={recordQuizEvent}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: /^A / }));
  fireEvent.click(screen.getByRole("button", { name: "Ver resultado" }));
  account.unmount();
  render(<Quiz hash="" userId="private-account" onEvent={recordQuizEvent} />);
  expect(request.mock.calls.map(([, options]) => options.body)).toEqual([
    "start",
    "complete",
  ]);
  expect(JSON.stringify(request.mock.calls)).not.toContain("private-account");
});

test("Galeguia referrals need consent and do not send the duel or count a game", () => {
  const event = { type: "fim_galeguia_click", placement: "challenge" } as const;
  recordQuizEvent(event);
  expect(track).not.toHaveBeenCalled();
  saveConsent("granted");
  recordQuizEvent(event);
  expect(track).toHaveBeenCalledWith(event.type, { placement: "challenge" });
  expect(JSON.stringify(vi.mocked(window.gtag!).mock.calls)).not.toContain(
    "private"
  );
  saveConsent("denied");
  recordQuizEvent(event);
  expect(track).toHaveBeenCalledOnce();
  expect(request).not.toHaveBeenCalled();
});
