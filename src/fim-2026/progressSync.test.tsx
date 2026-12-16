import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { vi, test, beforeEach, afterEach, expect } from "vitest";
import { accountGames, GameRepository, syncProgress } from "./progressSync";
import { Progress, readProgress, saveProgress, total } from "./storage";
import { useAnnualProgress } from "./useAnnualProgress";
import AnnualProfile from "./AnnualProfile";
import { questions } from "./questions";

vi.mock("../lib/supabase", () => ({ supabase: {} }));
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

function memoryRepository() {
  const games = new Map<string, Progress>();
  const repo: GameRepository = {
    read: async (id) => games.get(id) ?? null,
    write: async (id, game, revision) => {
      if (games.get(id)?.revision !== revision) return null;
      const saved = { ...game, revision: (revision ?? 0) + 1 };
      games.set(id, saved);
      return saved;
    },
  };
  return repo;
}

test("a second device gets the same progress, duel and alias without changing another profile", async () => {
  const repo = memoryRepository();
  const original = {
    answers: [1, 2],
    name: "Uxía",
    rival: "rival",
    revealed: true,
  };
  const { game } = await syncProgress("a", original, repo);
  expect(game.revision).toBe(1);
  const resumed = await syncProgress("a", { answers: [] }, repo);
  expect(resumed.game).toEqual(game);
  expect((await syncProgress("b", { answers: [] }, repo)).game.answers).toEqual(
    []
  );
  const advanced = await syncProgress(
    "a",
    { ...resumed.game, answers: [1, 2, 3], revealed: false },
    repo,
    true
  );
  expect(advanced.game.revision).toBe(2);
  expect((await syncProgress("a", original, repo)).game).toEqual(advanced.game);
});

test("concurrent saves cannot rewrite a pick, a completed game or a more recent nickname", async () => {
  const repo = memoryRepository();
  const first = (await syncProgress("a", { answers: [0] }, repo)).game;
  const a = { ...first, answers: Array(total).fill(0), name: "Alba" };
  const b = { ...first, answers: [0, 1] };
  await syncProgress("a", a, repo, true);
  const resolved = await syncProgress("a", b, repo, true);
  expect(resolved.conflict).toBe(true);
  expect(resolved.game.answers).toEqual(a.answers);
  const stale = await syncProgress("a", { ...a, name: "Stale" }, repo, true);
  expect(stale.game.name).toBe("Alba");
  expect(stale.game.revision).toBe(2);
});

function Screen({ id }: { id?: string }) {
  const { game, guest, changed, status, claim } = useAnnualProgress(id);
  return (
    <>
      <p>
        {status} {game.answers.join("") || "empty"}
      </p>
      <button onClick={() => claim()}>Import {guest.answers.length}</button>
      <button
        onClick={() => {
          const next = {
            ...readProgress(id),
            answers: [...readProgress(id).answers, 1],
          };
          saveProgress(next, id);
          changed(next);
        }}
      >
        Answer
      </button>
    </>
  );
}

test("guest games stay local until a successful, explicit claim", async () => {
  const r = memoryRepository();
  const read = vi.spyOn(accountGames, "read").mockImplementation(r.read);
  const write = vi.spyOn(accountGames, "write").mockImplementation(r.write);
  saveProgress({ answers: [3, 0] });
  const guest = render(<Screen />);
  expect(screen.getByText("ready 30")).toBeVisible();
  expect(read).not.toHaveBeenCalled();
  guest.unmount();
  render(<Screen id="a" />);
  await screen.findByText("ready empty");
  expect(write).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Import 2"));
  await screen.findByText("ready 30");
  expect(readProgress().answers).toEqual([]);
  expect(readProgress("a").answers).toEqual([3, 0]);
  expect((await r.read("a"))?.answers).toEqual([3, 0]);
});

test("a remote game created during claim wins, leaving the guest game untouched", async () => {
  const r = memoryRepository();
  vi.spyOn(accountGames, "read").mockImplementation(r.read);
  vi.spyOn(accountGames, "write").mockImplementation(r.write);
  saveProgress({ answers: [2] });
  render(<Screen id="b" />);
  await screen.findByText("ready empty");
  await r.write("b", { answers: [0, 1] });
  fireEvent.click(screen.getByText("Import 1"));
  await screen.findByText("ready 01");
  expect(readProgress().answers).toEqual([2]);
  expect(readProgress("b").answers).toEqual([0, 1]);
});

test("a slow save coalesces rapid answers, and offline progress retries when online", async () => {
  const r = memoryRepository();
  vi.spyOn(accountGames, "read").mockImplementation(r.read);
  let unblock!: () => void;
  vi.spyOn(accountGames, "write")
    .mockImplementation(r.write)
    .mockImplementationOnce(async (...args) => {
      await new Promise<void>((resolve) => {
        unblock = resolve;
      });
      return r.write(...args);
    });
  render(<Screen id="c" />);
  await screen.findByText("ready empty");
  fireEvent.click(screen.getByText("Answer"));
  fireEvent.click(screen.getByText("Answer"));
  fireEvent.click(screen.getByText("Answer"));
  await act(async () => unblock());
  await screen.findByText("ready 111");
  expect((await r.read("c"))?.revision).toBe(2);
  vi.mocked(accountGames.write).mockRejectedValueOnce(new Error("offline"));
  fireEvent.click(screen.getByText("Answer"));
  await screen.findByText(/offline/);
  expect(readProgress("c").answers).toHaveLength(4);
  fireEvent(window, new Event("online"));
  await screen.findByText("ready 1111");
  expect((await r.read("c"))?.answers).toHaveLength(4);
});

test("a late response cannot restore progress after logout and account switch", async () => {
  let finish!: (value: Progress) => void;
  vi.spyOn(accountGames, "read")
    .mockReturnValueOnce(
      new Promise<Progress>((resolve) => {
        finish = resolve;
      })
    )
    .mockResolvedValue(null);
  const view = render(<Screen key="a" id="a" />);
  view.rerender(<Screen key="b" id="b" />);
  await screen.findByText("ready empty");
  await act(async () => finish({ answers: [2, 2], revision: 1 }));
  expect(readProgress("a").answers).toHaveLength(0);
  expect(readProgress("b").answers).toHaveLength(0);
  expect(screen.getByText("ready empty")).toBeVisible();
});

test("the profile only shows its owner's existing annual game and calculates the final score", () => {
  saveProgress({ answers: [0] });
  const panel = render(<AnnualProfile userId="c" close={vi.fn()} />);
  expect(panel.container).toBeEmptyDOMElement();
  saveProgress({ answers: [0, 1] }, "c");
  panel.rerender(<AnnualProfile userId="c" close={vi.fn()} />);
  expect(screen.getByText("2 de 40 respostas")).toBeVisible();
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "/fim-2026/?jogar=1"
  );
  saveProgress({ answers: questions.map((q) => q.correct) }, "c");
  panel.rerender(<AnnualProfile userId="c" close={vi.fn()} />);
  expect(screen.getByText("40 de 40 acertos")).toBeVisible();
  expect(screen.getByRole("link")).toHaveAttribute("href", "/fim-2026/");
});
