import ReactDOM from "react-dom";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { supabase } from "../lib/supabase";
import { statsService } from "../services/statsService";
import { accountGames } from "./progressSync";
import { readProgress, saveProgress } from "./storage";
import { encodeDuel } from "./duel";

vi.mock("../lib/supabase", () => ({
  supabase: {
    auth: { getSession: vi.fn(), onAuthStateChange: vi.fn(), signOut: vi.fn() },
  },
}));
vi.mock("../services/statsService", () => ({
  statsService: {
    getUserProfile: vi.fn(),
    loadAccountHistory: vi.fn(),
    syncStatsToSupabase: vi.fn(),
  },
}));
vi.mock("../lib/analyticsProviders", () => ({ configureAnalytics: vi.fn() }));

test("the annual entry follows Logaliza login, offers an explicit transfer and removes account progress from the signed-out screen", async () => {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubEnv("VITE_FIM_2026_INVITE", "1");
  localStorage.clear();
  const token = encodeDuel("Iria", Array(40).fill(1));
  history.replaceState({}, "", "/fim-2026/#reto=" + token);
  saveProgress({ answers: [1, 2], rival: token });
  let notify!: (event: string, value: unknown) => void;
  vi.mocked(supabase.auth.onAuthStateChange).mockImplementation((callback) => {
    notify = callback as typeof notify;
    return { data: { subscription: { unsubscribe: vi.fn() } } } as any;
  });
  vi.mocked(supabase.auth.getSession).mockResolvedValue({
    data: { session: null },
    error: null,
  });
  vi.mocked(statsService.getUserProfile).mockResolvedValue({
    id: "a",
    username: "Alba",
    avatar_emoji: "🌊",
    avatar_color: "teal",
  } as any);
  vi.spyOn(accountGames, "read").mockResolvedValue(null);
  const write = vi
    .spyOn(accountGames, "write")
    .mockImplementation(async (_id, game) => ({ ...game, revision: 1 }));
  try {
    await act(async () => {
      await import("./main");
    });
    fireEvent.click(await screen.findByRole("button", { name: "Entrar" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    await act(async () => {
      notify("SIGNED_IN", { user: { id: "a", email: "secret@example.com" } });
    });
    const button = await screen.findByRole("button", {
      name: "Perfil de Alba",
    });
    expect(button).toHaveTextContent("🌊");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(write).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar na minha conta" })
    );
    await waitFor(() => expect(readProgress("a").answers).toEqual([1, 2]));
    expect(readProgress().answers).toEqual([]);
    expect(readProgress("a").rival).toBe(token);
    expect(screen.getByText(/Já respondiche a 2/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Perfil de Alba" }));
    expect(await screen.findByText("2 de 40 respostas")).toBeVisible();
    expect(document.body).not.toHaveTextContent("secret@example.com");
    await act(async () => {
      notify("SIGNED_OUT", null);
    });
    expect(screen.getByRole("button", { name: "Entrar" })).toBeVisible();
    expect(screen.queryByText(/Já respondiche/)).toBeNull();
    expect(screen.queryByText("Alba")).toBeNull();
    expect(statsService.loadAccountHistory).not.toHaveBeenCalled();
    expect(statsService.syncStatsToSupabase).not.toHaveBeenCalled();
  } finally {
    ReactDOM.unmountComponentAtNode(root);
    root.remove();
    history.replaceState({}, "", "/");
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
