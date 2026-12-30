import React from "react";
import confetti from "canvas-confetti";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { Game } from "./Game";
import { useAuth } from "../contexts/AuthContext";
import { getDayString, getGlobalContentForDay } from "../hooks/useTodays";
import { getCountryName, sanitizeCountryName } from "../domain/countries";
import listagemLigazons from "../domain/listagemLigazons";
import { GAME_LANGUAGE } from "../i18n";
import { gameStorageKey } from "../domain/gameStorage";
import { loadAllGuesses, saveGuesses } from "../domain/guess";
import { statsService } from "../services/statsService";
import { SettingsData } from "../hooks/useSettings";
import { saveProgress, total } from "../fim-2026/storage";

vi.mock("../contexts/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("canvas-confetti", () => ({ default: vi.fn() }));
vi.mock("../hooks/useNewsNotifications", () => ({ useNewsNotifications: vi.fn() }));
vi.mock("../services/championshipRecovery", () => ({ recoverMissedChampionshipResults: vi.fn().mockResolvedValue(0) }));
vi.mock("../services/statsService", () => ({ statsService: {
  getDailyResultFromSupabase: vi.fn(), syncDailyResultToSupabase: vi.fn(), syncStatsToSupabase: vi.fn(),
  getMonthlyLeaderboard: vi.fn(), getPreviousMonthlyLeaderboard: vi.fn(),
} }));

const settings: SettingsData = {
  showScale: false, noImageMode: false, rotationMode: false, distanceUnit: "km", theme: "light",
  shiftDayCount: 0, allowShiftingDay: false, updateNotificationDisabled: true,
};
const hit = { name: "Chantada", distance: 0, direction: "N" as const };
function setAccount(id: string | null) {
  vi.mocked(useAuth).mockReturnValue({ user: id ? { id } : null, loading: false, historyReady: Boolean(id) } as any);
}

beforeEach(() => {
  // Each invitation test opts in explicitly, even on a production CI runner.
  vi.stubEnv("VITE_FIM_2026_INVITE", "0");
  vi.clearAllMocks();
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  localStorage.clear();
  setAccount("original");
  vi.mocked(statsService.getDailyResultFromSupabase).mockResolvedValue(null);
  vi.mocked(statsService.syncDailyResultToSupabase).mockResolvedValue(null);
  vi.mocked(statsService.getMonthlyLeaderboard).mockResolvedValue([]);
  vi.mocked(statsService.getPreviousMonthlyLeaderboard).mockResolvedValue([]);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function useGameClock(date: string) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  return vi.spyOn(Date, "now").mockReturnValue(Date.parse(date));
}

async function advanceTime(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

function renderDailyGame() {
  const root = document.getElementById("root") ??
    document.body.appendChild(document.createElement("div"));
  root.id = "root";
  return render(<Game settingsData={settings} updateSettings={vi.fn()} />, { container: root });
}

function submitGuess(name: string) {
  fireEvent.change(screen.getByPlaceholderText("Comarca..."), {
    target: { value: name },
  });
  fireEvent.click(screen.getByRole("button", { name: /Adivinhar/ }));
}

test("keeps the result and resource links on the page even when confetti finishes", async () => {
  useGameClock("2026-10-25T12:00:00Z");
  let finishConfetti!: () => void;
  vi.mocked(confetti).mockReturnValueOnce(new Promise<undefined>(resolve => {
    finishConfetti = () => resolve(undefined);
  }));
  setAccount(null);
  const today = getGlobalContentForDay(getDayString());
  const comarca = getCountryName(GAME_LANGUAGE, today.country);
  const photoUrl = listagemLigazons[sanitizeCountryName(comarca)][today.imageNumber];
  const view = renderDailyGame();
  const dailyPhoto = screen.getByRole("img", { name: "country to guess" }).getAttribute("src");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

  submitGuess(comarca);
  const result = `Acertaste à 1.ª tentativa! ${comarca}`;
  expect(screen.getByRole("heading", { name: result })).toHaveFocus();
  expect(screen.getByRole("link", { name: "Saber mais sobre a imagem" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Ver o mapa das comarcas" })).toBeVisible();
  expect(confetti).toHaveBeenCalledWith(expect.objectContaining({ disableForReducedMotion: true }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await advanceTime(10000);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await act(async () => { finishConfetti(); });
  const links = screen.getByRole("navigation", { name: "Explorar a comarca de hoje" });
  expect(within(links).getByRole("link", { name: "Saber mais sobre a imagem" })).toHaveAttribute("href", photoUrl);
  expect(within(links).getAllByAltText("").map(image => image.getAttribute("src"))).toContain(dailyPhoto);
  const mapLink = within(links).getByRole("link", { name: "Ver o mapa das comarcas" });
  expect(mapLink).toHaveAttribute("href", "/maps/mapa-das-comarcas.html");
  expect(within(mapLink).getByAltText("")).toHaveAttribute("src", expect.stringContaining(".webp"));
  const championship = screen.getByRole("heading", { name: "Campeonato mensal" });
  expect(championship.compareDocumentPosition(links) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  view.unmount();
});

test.each([
  ["2026-12-26", "Lugo", "lug/lugo2.jpg", "muralla-romana-de-lugo"],
  ["2026-04-15", "Terra Chá", "tch/terracha6.jpg", "museo-do-castro-viladonga"],
])("pairs the %s photograph with the correct comarca and landmark", (date, comarca, file, landmark) => {
  useGameClock(`${date}T12:00:00Z`);
  setAccount(null);
  renderDailyGame();
  const photo = `/images/comarcas/${file}`;
  expect(screen.getByAltText("country to guess")).toHaveAttribute("src", photo);

  submitGuess(comarca);
  expect(screen.getByRole("heading", { name: `Acertaste à 1.ª tentativa! ${comarca}` })).toBeVisible();
  const link = screen.getByRole("link", { name: "Saber mais sobre a imagem" });
  expect(link).toHaveAttribute("href", expect.stringContaining(landmark));
  expect(within(link).getByAltText("")).toHaveAttribute("src", photo);
});

test("shows recording and map after four misses without opening a dialog", async () => {
  useGameClock("2026-10-24T12:00:00Z");
  setAccount(null);
  renderDailyGame();
  for (const name of ["Chantada", "Vigo", "Lugo"]) {
    submitGuess(name);
    expect(screen.queryByRole("navigation")).toBeNull();
  }
  submitGuess("Ourense");
  expect(screen.getByRole("heading", { name: "Esgotaste as tentativas. A comarca era Ponte Vedra" })).toHaveFocus();
  expect(confetti).not.toHaveBeenCalled();
  expect(screen.getByRole("link", { name: /Saber mais sobre a gravação/ })).toHaveAttribute("href", "https://apoi.museodopobo.gal/2953/");
  await advanceTime(10000);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("lets the player enter a bonus immediately and return to the result without an interruption", async () => {
  useGameClock("2026-10-25T12:00:00Z");
  setAccount(null);
  renderDailyGame();
  submitGuess("Vigo");
  submitGuess("Terra de Montes");
  const result = "Acertaste à 2.ª tentativa! Terra de Montes";
  expect(screen.getByRole("heading", { name: result })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Jogar bónus dos concelhos" }));
  await advanceTime(10000);
  expect(screen.getByRole("heading", { name: "Adivinha os concelhos" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
  expect(screen.getByRole("heading", { name: result })).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(confetti).toHaveBeenCalledTimes(1);
});

test("never replays the celebration on return", async () => {
  useGameClock("2026-10-25T12:00:00Z");
  setAccount(null);
  const game = renderDailyGame();
  submitGuess("Terra de Montes");
  game.unmount();
  renderDailyGame();
  await advanceTime(10000);
  expect(screen.getByRole("heading", { name: /Acertaste/ })).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(localStorage.getItem(gameStorageKey("lastPostGameGuideDay"))).toBeNull();
  expect(confetti).toHaveBeenCalledTimes(1);
});

test("keeps today's audio challenge playable with the same comarca's image when its audio source is unavailable", async () => {
  vi.spyOn(Date, "now").mockReturnValue(new Date("2026-10-24T10:00:00+02:00").getTime());
  setAccount(null);
  const { container } = render(<Game settingsData={{ ...settings, noImageMode: true, rotationMode: true }} updateSettings={vi.fn()} />);
  await waitFor(() => expect(container.querySelector("audio")).toHaveAttribute("src", "https://apoi.museodopobo.gal/2953/1/MPG_NoCa_0044_001_id2953.mp3"));
  expect(screen.queryByRole("img", { name: "Pista visual alternativa da comarca" })).not.toBeInTheDocument();

  fireEvent.error(container.querySelector("audio")!);
  const clue = screen.getByRole("img", { name: "Pista visual alternativa da comarca" });
  expect(clue).toBeVisible();
  expect(clue.getAttribute("src")).toMatch(/\/pon\/[^/]+2\.jpg$/);
  expect(clue.style.transform).toBe("");
  expect(loadAllGuesses()).toEqual({});
  expect(statsService.syncDailyResultToSupabase).not.toHaveBeenCalled();

});

test("never submits the original account's completed game or bonuses after switching accounts", async () => {
  const day = getDayString();
  saveGuesses(day, [hit], "original");
  localStorage.setItem(gameStorageKey(`guessedShield-${day}`, "original"), "true");
  localStorage.setItem(gameStorageKey(`guessedMap-${day}`, "original"), "true");
  const props = { settingsData: settings, updateSettings: vi.fn() };
  const view = render(<Game {...props} />);
  await waitFor(() => expect(statsService.syncDailyResultToSupabase).toHaveBeenCalledWith("original", day, [hit], true, true, false));
  setAccount("secondary");
  view.rerender(<Game {...props} />);
  await waitFor(() => expect(statsService.getDailyResultFromSupabase).toHaveBeenCalledWith("secondary", day));
  expect(vi.mocked(statsService.syncDailyResultToSupabase).mock.calls.every(([id]) => id === "original")).toBe(true);
  expect(loadAllGuesses("secondary")).toEqual({});
  expect(localStorage.getItem(gameStorageKey(`guessedShield-${day}`, "secondary"))).toBe("false");
});

test("ignores a remote result that arrives after logout and another login", async () => {
  let resolve!: (result: any) => void;
  const pending = new Promise<any>(done => { resolve = done; });
  vi.mocked(statsService.getDailyResultFromSupabase).mockImplementation(id =>
    id === "original" ? pending : Promise.resolve(null)
  );
  const props = { settingsData: settings, updateSettings: vi.fn() };
  const view = render(<Game {...props} />);
  setAccount(null);
  view.rerender(<Game {...props} />);
  setAccount("secondary");
  view.rerender(<Game {...props} />);
  await act(async () => resolve({ user_id: "original", game_date: getDayString(), guesses: [hit], shield_bonus: true }));
  expect(statsService.syncDailyResultToSupabase).not.toHaveBeenCalled();
  expect(loadAllGuesses("secondary")).toEqual({});
  expect(loadAllGuesses()).toEqual({});
});

test("does not overwrite aggregate statistics when account history could not be loaded", async () => {
  const day = getDayString();
  saveGuesses(day, [hit], "original");
  vi.mocked(useAuth).mockReturnValue({ user: { id: "original" }, loading: false, historyReady: false } as any);
  vi.mocked(statsService.syncDailyResultToSupabase).mockResolvedValue({ user_id: "original", guesses: [hit] } as any);
  render(<Game settingsData={settings} updateSettings={vi.fn()} />);
  await waitFor(() => expect(statsService.getMonthlyLeaderboard).toHaveBeenCalled());
  expect(statsService.syncDailyResultToSupabase).toHaveBeenCalledWith("original", day, [hit], false, false, false);
  expect(statsService.syncStatsToSupabase).not.toHaveBeenCalled();
});

function todaysComarca() {
  return getCountryName(GAME_LANGUAGE, getGlobalContentForDay(getDayString()).country);
}

test("does not advertise the year-end quiz in December without explicit activation", async () => {
  useGameClock("2026-12-15T12:00:00Z");
  setAccount(null);
  renderDailyGame();
  submitGuess(todaysComarca());
  await advanceTime(12000);
  expect(screen.queryByText("As 40 do ano")).not.toBeInTheDocument();
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("a player who skips bonuses sees the invitation before guessing and after the win, under the bonus actions", async () => {
  vi.stubEnv("VITE_FIM_2026_INVITE", "1");
  useGameClock("2026-12-15T12:00:00Z");
  setAccount(null);
  renderDailyGame();
  const top = screen.getByRole("link", { name: /As 40 do ano.*Jogar/ });
  expect(top).toHaveAttribute("href", "/fim-2026/?jogar=1");
  saveProgress({ answers: [1,2,3] });
  fireEvent(window, new StorageEvent("storage"));
  expect(top).toHaveTextContent("3/40");
  expect(top).toHaveTextContent("Continuar");
  submitGuess(todaysComarca());
  expect(screen.getByRole("heading", { name: /Acertaste/ })).toHaveFocus();
  const end = screen.getByRole("link", { name: /As 40 do ano.*Continuar/ });
  const button = screen.getByRole("button", { name: "Jogar bónus dos concelhos" });
  expect(button.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(end.compareDocumentPosition(screen.getByRole("heading", { name: "Campeonato mensal" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await advanceTime(12000);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("after a loss and after completion in another tab the result stays accessible without another invitation", () => {
  vi.stubEnv("VITE_FIM_2026_INVITE", "1");
  useGameClock("2026-12-17T12:00:00Z");
  setAccount(null);
  renderDailyGame();
  const misses = ["Vigo", "Lugo", "Chantada", "Ourense", "Ortegal"].filter(name => name !== todaysComarca());
  for (const name of misses.slice(0,4)) submitGuess(name);
  expect(screen.getByRole("heading", { name: /Esgotaste as tentativas/ })).toBeVisible();
  expect(screen.getByRole("link", { name: /As 40 do ano.*Jogar/ })).toBeVisible();
  saveProgress({ answers: Array(total).fill(0) });
  fireEvent(window, new StorageEvent("storage"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("link", { name: /As 40 do ano.*Ver resultado e desafiar/ })).toHaveAttribute("href", "/fim-2026/");
});

test("hides the opening invitation on completion and expires at midnight in Galicia", async () => {
  vi.stubEnv("VITE_FIM_2026_INVITE", "1");
  const clock = useGameClock("2026-12-31T22:59:59Z");
  setAccount(null);
  saveProgress({ answers: Array(total).fill(1) });
  renderDailyGame();
  expect(screen.queryByText("As 40 do ano")).toBeNull();
  submitGuess(todaysComarca());
  expect(screen.getByText("As 40 do ano")).toBeVisible();
  clock.mockReturnValue(Date.parse("2026-12-31T23:00:01Z"));
  await advanceTime(2000);
  expect(screen.queryByText("As 40 do ano")).toBeNull();
});

test("a visitor from the 40 can finish the daily, share the rematch and return without an automatic invitation", async () => {
  useGameClock("2026-12-15T12:00:00Z");
  setAccount(null);
  vi.stubEnv("VITE_FIM_2026_INVITE", "1");
  history.replaceState({}, "", "/?de=fim-2026&duelo=lost");
  try {
    renderDailyGame();
    expect(screen.queryByText("As 40 do ano")).toBeNull();
    expect(screen.getByText(/A seta e a distáncia/)).toBeVisible();
    submitGuess(todaysComarca());
    expect(screen.getByRole("button", { name: /Partilhar a desforra/ })).toBeVisible();
    expect(screen.getByText(/1 de janeiro/)).toBeVisible();
    expect(screen.getByRole("link", { name: /Voltar às 40/ })).toHaveAttribute("href", "/fim-2026/");
    await advanceTime(12000);
    expect(screen.queryByRole("dialog")).toBeNull();
  } finally {
    history.replaceState({}, "", "/");
  }
});

test("a rematch hides the mark until the daily is over and compares only today's results", () => {
  useGameClock("2026-12-15T12:00:00Z");
  setAccount(null);
  history.replaceState({}, "", "/?de=desforra&dia=2026-12-15&marca=3");
  try {
    const view = renderDailyGame();
    expect(screen.getByText(/Aceitache a desforra/)).toBeVisible();
    expect(screen.queryByText(/Rival 3/)).toBeNull();
    submitGuess(todaysComarca());
    expect(screen.getByText(/Ganhache a desforra! Ti 1\/4 · Rival 3\/4/)).toBeVisible();
    view.unmount();
    history.replaceState({}, "", "/?de=desforra&dia=2026-12-14&marca=3");
    renderDailyGame();
    expect(screen.queryByText(/Rival 3/)).toBeNull();
  } finally {
    history.replaceState({}, "", "/");
  }
});

test("returning from the special flushes an interrupted save without showing another invitation", async () => {
  vi.stubEnv("VITE_FIM_2026_INVITE", "1");
  const { accountGames } = await import("../fim-2026/progressSync");
  const read = vi.spyOn(accountGames, "read").mockResolvedValue(null);
  const write = vi.spyOn(accountGames, "write").mockImplementation(async (_id,game) => ({...game, revision:1}));
  history.replaceState({}, "", "/?de=fim-2026");
  try {
    saveProgress({ answers: [1,3], revealed:true }, "original");
    renderDailyGame();
    await waitFor(() => expect(write).toHaveBeenCalledWith("original", expect.objectContaining({ answers: [1,3] }), undefined));
    expect(read).toHaveBeenCalledWith("original");
    expect(screen.queryByText("As 40 do ano")).toBeNull();
  } finally {
    history.replaceState({}, "", "/");
  }
});
