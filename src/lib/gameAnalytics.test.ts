import { beforeEach, expect, test, vi } from "vitest";
import { track } from "@vercel/analytics";
import { classifyEntry, recordGameGuess, rememberEntry, saveConsent, recordAnnualEvent, recordBonus, registrationConfirmed, registrationIntent } from "./gameAnalytics";
import { MAX_TRY_COUNT } from "../domain/scoring";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));
afterEach(() => { delete window.gtag; vi.unstubAllEnvs(); });
const base = "https://logaliza.vercel.app/";
const ig = "?utm_source=instagram&utm_medium=paid_social&utm_campaign=proba_2e";
const day = "2026-11-21";

beforeEach(() => {
  vi.clearAllMocks();
  window.gtag = vi.fn();
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState({}, "", "/");
});

test("recognizes ad links and app referrals without sending click IDs or arbitrary URL values", () => {
  expect(classifyEntry(new URL(ig, base), "")).toEqual({ source: "instagram", medium: "paid_social", campaign: "proba_2e" });
  expect(classifyEntry(new URL("?twclid=test-private", base), "")).toEqual({ source: "x", medium: "paid_social", campaign: "unmarked" });
  expect(classifyEntry(new URL("?fbclid=test-private", base), "https://m.facebook.com/a")).toEqual({ source: "facebook", medium: "social", campaign: "unmarked" });
  expect(classifyEntry(new URL(base), "android-app://com.twitter.android")).toMatchObject({ source: "x", medium: "social" });
  expect(classifyEntry(new URL("?utm_source=someone@example.org&utm_campaign=secret", base), "")).toEqual({ source: "other", medium: "referral", campaign: "other" });
  expect(classifyEntry(new URL(base), "")).toMatchObject({ source: "direct_or_unknown" });
});

test("keeps the first guess's source over a reload or change of campaign and counts a second-guess win exactly once", async () => {
  history.replaceState({}, "", ig);
  saveConsent("granted");
  rememberEntry();
  await recordGameGuess("daily", day, 1, false);
  await recordGameGuess("daily", day, 1, false);
  history.replaceState({}, "", "?utm_source=facebook&utm_medium=social");
  rememberEntry();
  await recordGameGuess("daily", day, 2, true);
  await recordGameGuess("daily", day, 2, true);
  const entry = { mode: "daily", source: "instagram", medium: "paid_social", campaign: "proba_2e" };
  expect(vi.mocked(track).mock.calls).toEqual([
    ["game_start", { mode: "daily", campaign: "proba_2e" }],
    ["game_complete", { campaign: "proba_2e", result: "won" }],
  ]);
  expect(window.gtag).toHaveBeenCalledWith("event", "game_complete",
    expect.objectContaining({ ...entry, attempts: 2, result: "won" }));
});

test("does not backfill ongoing games, send after withdrawal, or measure before opt-in", async () => {
  await recordGameGuess("daily", day, 1, false);
  saveConsent("granted");
  await recordGameGuess("daily", day, 2, true);
  expect(track).not.toHaveBeenCalled();
  await recordGameGuess("daily", "new", 1, false);
  saveConsent("denied");
  await recordGameGuess("daily", "new", 2, true);
  saveConsent("granted");
  await recordGameGuess("daily", "new", 2, true);
  expect(track).toHaveBeenCalledTimes(1);
});

test("counts first-guess wins, exhausted attempts and pilot puzzles separately", async () => {
  saveConsent("granted");
  await recordGameGuess("daily", day, 1, true);
  for (let n = 1; n <= MAX_TRY_COUNT; n++) await recordGameGuess("audio_pilot", day, n, false);
  const completions = vi.mocked(window.gtag!).mock.calls.filter(([, name]) => name === "game_complete");
  expect(completions.map(([, , properties]) => properties)).toEqual([
    expect.objectContaining({ mode: "daily", attempts: 1, result: "won" }),
    expect.objectContaining({ mode: "audio_pilot", attempts: MAX_TRY_COUNT, result: "lost" }),
  ]);
});

test("honours a browser privacy signal even with a previously saved opt-in", async () => {
  saveConsent("granted");
  Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });
  try {
    await recordGameGuess("daily", day, 1, true);
    expect(track).not.toHaveBeenCalled();
  } finally {
    Reflect.deleteProperty(navigator, "globalPrivacyControl");
  }
});

test("measures the special's arrival, daily completion and one and seven day returns only after opt-in", async () => {
  history.replaceState({}, "", "/?de=fim-2026&duelo=lost#reto=private");
  rememberEntry();
  expect(track).not.toHaveBeenCalled();
  saveConsent("granted");
  rememberEntry();
  rememberEntry();
  await recordGameGuess("daily", "2026-12-29", 1, true);
  history.replaceState({}, "", "/");
  rememberEntry();
  for (const date of ["2026-12-30", "2026-12-30", "2026-12-31", "2027-01-05"]) {
    await recordGameGuess("daily", date, 1, false);
  }
  const events = vi.mocked(track).mock.calls;
  expect(events.filter(([name]) => name === "daily_arrival")).toEqual([["daily_arrival", { campaign: "fim_2026" }]]);
  expect(events).toContainEqual(["game_complete", expect.objectContaining({campaign: "fim_2026"})]);
  expect(events.filter(([name]) => name === "daily_return")).toEqual([
    ["daily_return", { campaign: "fim_2026", days: 1 }],
    ["daily_return", { campaign: "fim_2026", days: 7 }],
  ]);
  expect(JSON.stringify(events)).not.toMatch(/private|duelo|2026-12/);
  saveConsent("denied");
  expect(localStorage.getItem("logaliza:analytics:v1:fim-2026")).toBeNull();
});

test("uses no identifiers, token, answers or query data in events and distinguishes each bonus attempt", async () => {
  history.replaceState({}, "", "/fim-2026/?jogar=1#reto=secret");
  recordAnnualEvent({ type: "fim_start", duel: true });
  expect(track).not.toHaveBeenCalled();
  saveConsent("granted");
  recordAnnualEvent({ type: "fim_invite_view", placement: "start", state: "new" });
  recordAnnualEvent({ type: "fim_invite_click", placement: "end", state: "resume" });
  recordAnnualEvent({ type: "fim_complete", duel: true, score: 28 });
  history.replaceState({}, "", "/?de=fim-2026&duelo=lost");
  rememberEntry();
  await recordGameGuess("daily", day, 1, true);
  recordBonus(day, "shield", false);
  recordBonus(day, "shield", true);
  recordBonus(day, "map", true);
  recordBonus(day, "municipalities", false);
  const hits = vi.mocked(track).mock.calls;
  expect(hits.filter(([event]) => event === "bonus_attempt")).toEqual([
    ["bonus_attempt", { bonus: "shield", correct: false }],
    ["bonus_attempt", { bonus: "map", correct: true }],
    ["bonus_attempt", { bonus: "municipalities", correct: false }],
  ]);
  expect(hits.every(([, props]) => Object.keys(props ?? {}).length <= 2)).toBe(true);
  expect(JSON.stringify([...hits, ...vi.mocked(window.gtag!).mock.calls])).not.toMatch(/secret|reto=|duelo=|jogar=|2026-11|answers/);
  saveConsent("denied");
  recordAnnualEvent({ type: "fim_pause", question: 3 });
  expect(track).not.toHaveBeenCalledWith("fim_pause", expect.anything());
});

test("does not count returning players as new registrations or count confirmation twice", () => {
  history.replaceState({}, "", "/fim-2026/");
  saveConsent("granted");
  registrationIntent("google");
  registrationConfirmed("2025-01-01");
  registrationIntent("email");
  registrationConfirmed(new Date().toISOString());
  registrationConfirmed(new Date().toISOString());
  expect(vi.mocked(track).mock.calls.filter(([name]) => name === "registration_confirmed"))
    .toEqual([["registration_confirmed", { campaign: "fim_2026", method: "email" }]]);
});

test("an integrated preview never sends test play, even with opt-in", async () => {
  vi.stubEnv("VITE_FIM_2026_STAGING", "1");
  saveConsent("granted");
  history.replaceState({}, "", "/?de=fim-2026");
  rememberEntry();
  recordAnnualEvent({ type: "fim_complete", score: 40, duel: false });
  await recordGameGuess("daily", day, 1, true);
  recordBonus(day, "map", true);
  registrationIntent("email");
  expect(track).not.toHaveBeenCalled();
  expect(window.gtag).not.toHaveBeenCalled();
});
