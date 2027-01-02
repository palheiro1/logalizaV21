import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import "../i18n";
import { dailyImagePath } from "../domain/countries";
import { saveGuesses } from "../domain/guess";
import { calculateDailyScore } from "../domain/scoring";
import { getGlobalContentForDay } from "../hooks/useTodays";
import { statsService } from "../services/statsService";
import { reviewPhoto } from "./reviewRotation";
import { archive, memoryFor } from "./archive";
import { DailyCard } from "./DailyCard";
import { ReviewDaily, ReviewDailyCard } from "./ReviewDaily";
import { images } from "./images";
import { Quiz } from "./Quiz";
import { questions } from "./questions";
import { compareDaily, dailyEntry, rematchMessage } from "./rematch";
import { readProgress, saveProgress } from "./storage";

vi.mock("../services/statsService", () => ({
  statsService: { getDailyResultFromSupabase: vi.fn().mockResolvedValue(null) },
}));
const settings = { noImageMode: false, rotationMode: false };
const hit = { name: "Arnoia", distance: 0, direction: "N" as const };
const miss = { name: "Ponte Vedra", distance: 50000, direction: "E" as const };
const answers = questions.map((q) => q.correct);

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-15T11:30:00Z"));
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("every 2026 archive date matches the original photograph of a real visual round", () => {
  expect(Object.keys(archive)).toHaveLength(28);
  for (const [n, [code, ...dates]] of Object.entries(archive)) {
    for (const date of dates) {
      const selection = getGlobalContentForDay("2026-" + date);
      expect(selection.audioSample).toBeUndefined();
      expect(selection.country.code).toBe(code);
      expect(dailyImagePath(selection.country, selection.imageNumber, "archive")).toBe(
        images[Number(n) - 1].src
      );
    }
  }
  expect(questions.every((q) => q.explanation.length > 35)).toBe(true);
});

test("shows explanations and the current player's memory only after answering, including in review", () => {
  saveProgress({ answers: [0] }, "ana");
  saveGuesses("2026-07-24", [miss, hit], "ana");
  saveGuesses("2026-07-24", [hit], "rui");
  const game = render(<Quiz userId="ana" hash="" autoStart />);
  expect(screen.queryByText(questions[1].explanation)).toBeNull();
  expect(screen.queryByText(/24 de julho/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /^A Umha bexiga/ }));
  expect(screen.getByText(questions[1].explanation)).toBeVisible();
  expect(screen.getByText(/24 de julho de 2026/)).toBeVisible();
  expect(screen.getByText(/Naquele dia acertache à 2/)).toBeVisible();
  expect(memoryFor(2, "rui")?.tries).toBe(1);
  expect(memoryFor(2)?.tries).toBeNull();
  saveGuesses("2026-03-13", [hit], "ana");
  expect(memoryFor(5, "ana")?.day).toBe("2026-03-13");
  expect(memoryFor(5, "rui")?.day).toBe("2026-08-25");
  game.unmount();
  saveProgress({ answers }, "ana");
  render(<Quiz userId="ana" hash="" />);
  fireEvent.click(screen.getByRole("button", { name: "Pergunta 2, acerto" }));
  expect(screen.getByText(questions[1].explanation)).toBeVisible();
});

test("a simulated result can be reviewed and never changes the real quiz", () => {
  saveProgress({ answers: [2, 3] });
  render(
    <Quiz
      hash=""
      example={{ answers }}
      renderDaily={(outcome) => (
        <DailyCard outcome={outcome} settings={settings} />
      )}
    />
  );
  expect(screen.getByText(/Resultado de exemplo/)).toBeVisible();
  expect(screen.getByText("E a 41, sabes?")).toBeVisible();
  expect(
    screen.getByRole("link", { name: /Jogar o Logaliza/ })
  ).toHaveAttribute("href", "/?de=fim-2026");
  fireEvent.click(screen.getByRole("button", { name: "Copiar ligaçom" }));
  expect(readProgress().answers).toEqual([2, 3]);
});

test("the 41st clue uses the daily image and correct rematch CTA without using an attempt", () => {
  const { country, imageNumber } = getGlobalContentForDay("2026-12-15");
  const view = render(<DailyCard outcome="lost" settings={settings} />);
  expect(screen.getByRole("img")).toHaveAttribute(
    "src",
    dailyImagePath(country, imageNumber)
  );
  expect(screen.getByText(/Queres a desforra/)).toBeVisible();
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "/?de=fim-2026&duelo=lost"
  );
  expect(localStorage.length).toBe(0);
  view.unmount();
  render(
    <DailyCard outcome="won" settings={{ ...settings, noImageMode: true }} />
  );
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText(/Ganhache nas 40/)).toBeVisible();
});

test("audio days reuse the actual clip and fall back to the same photograph", () => {
  vi.setSystemTime(new Date("2026-12-17T10:00:00Z"));
  const selection = getGlobalContentForDay("2026-12-17");
  const { container } = render(<DailyCard outcome="tie" settings={settings} />);
  expect(screen.getByText(/Desempatamos/)).toBeVisible();
  const audio = container.querySelector("audio")!;
  expect(audio).toHaveAttribute("src", selection.audioSample!.audioUrl);
  fireEvent.error(audio);
  expect(screen.getByRole("img")).toHaveAttribute(
    "src",
    dailyImagePath(selection.country, selection.imageNumber)
  );
});

test("the daily card reflects another tab, counts down and changes at Galician midnight", () => {
  vi.setSystemTime(new Date("2026-12-15T22:59:58Z"));
  render(<DailyCard outcome="solo" settings={settings} />);
  saveGuesses("2026-12-15", [miss, miss, miss, miss]);
  fireEvent(window, new Event("storage"));
  expect(screen.getByText("00:00:02")).toBeVisible();
  expect(screen.queryByText("E a 41, sabes?")).toBeNull();
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(screen.getByText("E a 41, sabes?")).toBeVisible();
  const { country, imageNumber } = getGlobalContentForDay("2026-12-16");
  expect(screen.getByRole("img")).toHaveAttribute(
    "src",
    dailyImagePath(country, imageNumber)
  );
});

test("recognizes a signed-in player's daily result without writing it into the quiz", async () => {
  vi.mocked(statsService.getDailyResultFromSupabase).mockResolvedValueOnce({
    user_id: "a",
    game_date: "2026-12-15",
    guesses: [hit],
  } as any);
  await act(async () => {
    render(<DailyCard outcome="won" userId="a" settings={settings} />);
  });
  expect(screen.getByText(/Hoje já jogache/)).toBeVisible();
  expect(readProgress("a").answers).toEqual([]);
});

test("shares a dated, anonymous rematch with clipboard and manual fallback", async () => {
  saveGuesses("2026-12-15", [miss, hit]);
  const writeText = vi
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new Error("blocked"));
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  render(<DailyCard outcome="lost" settings={settings} />);
  const button = screen.getByRole("button", { name: /Partilhar a desforra/ });
  await act(async () => {
    fireEvent.click(button);
  });
  const text = writeText.mock.calls[0][0];
  expect(text).toContain("Nas 40 ganhache tu.");
  expect(text).toContain("à 2.ª tentativa");
  expect(text).not.toMatch(/Arnoia|Ponte Vedra|#reto/);
  expect(dailyEntry(new URL(text.split("\n")[1]).search)).toEqual({
    kind: "rematch",
    day: "2026-12-15",
    mark: 2,
  });
  await act(async () => {
    fireEvent.click(button);
  });
  expect(screen.getByRole("textbox")).toHaveValue(text);
});

test("a solo invitation challenges a friend to the daily round", () => {
  const score = calculateDailyScore([hit], false, false);
  const message = rematchMessage("2026-12-15", score, "solo");
  expect(message.text).toMatch(/^Desafio-te ao Logaliza de hoje!/);
});

test("a missed daily challenge does not beat a fourth guess and incompatible links are ignored", () => {
  const failed = calculateDailyScore(Array(4).fill(miss), false, false);
  expect(compareDaily(failed, 4)).toMatch(/Ganhou o teu rival/);
  expect(compareDaily(failed, null)).toMatch(/Empate/);
  expect(rematchMessage("2026-12-15", failed, "tie").url).toMatch(/marca=x$/);
  expect(dailyEntry("?de=desforra&dia=2026-12-15&marca=50")).toBeNull();
});

test("the photo-only preview matches every real clue through December and January", () => {
  for (let i = 1; i <= 62; i++) {
    const day = new Date(Date.UTC(2026, 11, i)).toISOString().slice(0, 10);
    const { country, imageNumber } = getGlobalContentForDay(day);
    expect(reviewPhoto(day)).toEqual({ country, imageNumber });
  }
});

test("in guest review the teaser only shows the public photo, even on a recording day", () => {
  vi.setSystemTime(new Date("2026-12-17T10:00:00Z"));
  const { country, imageNumber } = getGlobalContentForDay("2026-12-17");
  const { container } = render(<ReviewDailyCard outcome="tie" />);
  expect(screen.getByRole("img")).toHaveAttribute(
    "src",
    dailyImagePath(country, imageNumber)
  );
  expect(container.querySelector("audio")).toBeNull();
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "/?de=fim-2026&duelo=tie"
  );
  expect(statsService.getDailyResultFromSupabase).not.toHaveBeenCalled();
});

test("the guest review lets a reviewer play today's clue and share a rematch without changing the 40 or posting to the leaderboard", () => {
  saveProgress({ answers: [1, 2, 3] });
  history.replaceState({}, "", "/?de=fim-2026&duelo=lost");
  try {
    const { country } = getGlobalContentForDay("2026-12-15");
    render(<ReviewDaily />);
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: country.code },
    });
    fireEvent.click(screen.getByRole("button", { name: "Adivinhar" }));
    expect(screen.getByText(/Acertache!/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: /Partilhar a desforra/ })
    ).toBeVisible();
    expect(screen.getByText(/1 de janeiro/)).toBeVisible();
    expect(readProgress().answers).toEqual([1, 2, 3]);
    expect(statsService.getDailyResultFromSupabase).not.toHaveBeenCalled();
  } finally {
    history.replaceState({}, "", "/");
  }
});
