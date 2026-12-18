import { expect, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import html from "../../liga/index.html?raw";
import schema from "../../supabase/migrations/20261215085740_como_chegar_monthly_championship.sql?raw";
import atlas from "./atlas.json";
import { connect } from "./connections";
import { challenge, play } from "./api";

vi.mock("./api", () => ({
  challenge: vi.fn(),
  play: vi.fn(),
  leaderboard: vi.fn().mockResolvedValue({ rows: [] }),
}));

const daily = {
  day: "2026-12-14",
  a: "COR",
  b: "VIG",
  c: "COM",
  preseason: true,
};
const get = (id: string) => document.getElementById(id)!;
const select = (code: string) => {
  get("drop").click();
  expect(get("options").childElementCount).toBe(51);
  get("opt-" + code).click();
  get("go").click();
};
const ready = () =>
  waitFor(() => expect(get("game")).toHaveAttribute("aria-busy", "false"));
let setPlayer: (user: string | null | undefined) => void;

beforeAll(async () => {
  document.body.innerHTML = new DOMParser().parseFromString(
    html,
    "text/html"
  ).body.innerHTML;
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  ({ setPlayer } = await import("./game"));
});
beforeEach(() => {
  history.replaceState(null, "", "/liga/");
  vi.mocked(challenge).mockReset().mockResolvedValue(daily);
  vi.mocked(play)
    .mockReset()
    .mockResolvedValue({ path: ["COR"], status: "playing", version: 0 });
});

test("The 51 map shapes and all their neighbours match the server atlas", () => {
  const edges = Array.from(
    schema.matchAll(/\('([A-Z]{3})', '\{([A-Z,]+)\}'\)/g)
  );
  expect(edges).toHaveLength(51);
  expect(Object.keys(atlas)).toHaveLength(51);
  for (const [, key, list] of edges) {
    expect(get("shape-" + key)).toBeTruthy();
    expect(atlas[key as keyof typeof atlas].near).toEqual(list.split(","));
  }
});

test("Guests can play through an outage without exposing distances or claiming points", async () => {
  vi.mocked(challenge).mockRejectedValueOnce(new Error("offline"));
  history.replaceState(null, "", "/liga/?rota=cor-vig");
  setPlayer(null);
  await ready();
  expect(get("standingMode")).toHaveTextContent("Treino local");
  expect(get("go")).toHaveAccessibleName("Ligar");
  expect(get("hint")).toHaveAccessibleName("Pista");
  expect(get("share")).toHaveAccessibleName("Partilhar viagem");
  expect(get("regions").childElementCount).toBe(2);
  expect(get("area-COR")).toHaveClass("origin");
  expect(get("area-VIG")).toHaveClass("end");
  expect(document.querySelector(".game-banner")).toHaveAttribute("alt", "Liga!");
  expect(get("title")).toHaveTextContent(/→/);
  expect(get("stepsCount")).toHaveTextContent("00");
  select("VDO");
  expect(get("stepsCount")).toHaveTextContent("00");
  expect(get("errorCount")).toHaveTextContent("01");
  expect(get("area-VDO")).toHaveClass("wrong");
  for (const code of ["ORD", "COM", "CAL", "PON"]) {
    expect(get("interactive").textContent).not.toMatch(/mínimo de \d+|\d+ passos?, o mínimo/i);
    expect(get("score")).toBeEmptyDOMElement();
    select(code);
    expect(get("area-" + code)).toHaveClass("correct");
  }
  expect(get("score")).toHaveTextContent("5 passos, o mínimo possível");
  expect(get("stepsCount")).toHaveTextContent("05");
  expect(get("score")).toHaveTextContent("1 erro");
  expect(get("area-VIG")).toHaveClass("correct");
  expect(get("restart")).toHaveAccessibleName("Recomeçar");
  expect(get("share")).toHaveAccessibleName("Partilhar resultado");
  expect(get("myPoints")).not.toBeVisible();
  expect(play).not.toHaveBeenCalled();
});

test("all 120 orders of the Arçua to Límia chain arrive with six crossings", () => {
  const trip = { a: "ARC", b: "LIM", c: null };
  const middle = ["TME", "ULH", "CHA", "OUR", "ARN"];
  let count = 0;
  function visit(path: string[], picks: Map<string, boolean>) {
    if (picks.has(trip.b)) {
      expect(path).toEqual([trip.a, ...middle, trip.b]);
      expect(Array.from(picks.values()).every(Boolean)).toBe(true);
      count++;
      return;
    }
    for (const key of middle) {
      if (picks.has(key)) continue;
      const next = connect(
        trip,
        new Map(picks).set(key, false),
        path[path.length - 1],
        key
      );
      visit(next.path, next.picks);
    }
  }
  visit([trip.a], new Map());
  expect(count).toBe(120);
});

async function practice(rota: string) {
  setPlayer(undefined);
  history.replaceState(null, "", "/liga/?rota=" + rota);
  setPlayer(null);
  await ready();
}

test("accepts a longer route, reconnects islands and shares the real length", async () => {
  await practice("arc-lim");
  select("TME");
  expect(get("area-TME")).toHaveClass("correct");
  expect(get("journey")).toHaveTextContent("Terra de Melide");
  select("OUR");
  select("CHA");
  expect(get("area-CHA")).toHaveClass("wrong");
  expect(get("errorCount")).toHaveTextContent("02");
  select("ULH");
  expect(get("area-OUR")).toHaveClass("correct");
  // ULH connects the two earlier picks, but is just two crossings from ARC.
  expect(get("stepsCount")).toHaveTextContent("02");
  expect(get("errorCount")).toHaveTextContent("00");
  expect(get("area-CHA")).toHaveClass("correct");
  expect(get("score")).toBeEmptyDOMElement();
  expect(get("interactive").textContent).not.toMatch(/mínimo de \d+|\d+ passos?, o mínimo/i);
  select("ARN");
  expect(get("winTitle")).toHaveTextContent("Chegaste à Límia!");
  expect(get("score")).toHaveTextContent("6 passos · Mínimo de 5 passos");
  expect(get("score")).toHaveTextContent("0 erros");
  expect(get("journey")).toHaveTextContent(
    /Arçua.*Terra de Melide.*Ulhoa.*Chantada.*Ourense.*Arnoia.*Límia/
  );
  get("share").click();
  const text = (get("copy") as HTMLTextAreaElement).value;
  expect(text).toContain("Liga! · LoGaliZa");
  expect(text).toContain("/liga/?rota=arc-lim");
  expect(text).toContain("Cheguei em 6 passos");
  expect(text).toContain("menos passos");
  expect(text).not.toMatch(/perfeita|Chantada|Arnoia/);
  expect(play).not.toHaveBeenCalled();
});

test("the player can branch and ask for a hint even after leaving the shortest path", async () => {
  await practice("arc-lim");
  select("TME");
  select("TME");
  get("hint").click();
  expect(get("clueCount")).toHaveTextContent("01");
  expect(get("feedback")).toHaveTextContent(/Pista · Segue por (Deça|Ulhoa)/);
  for (const k of ["DEC", "CHA", "OUR", "ARN"]) select(k);
  expect(get("score")).toHaveTextContent("5 passos, o mínimo possível");
  expect(get("score")).toHaveTextContent("1 erro · 1 pista");
  expect(get("area-TME")).toHaveClass("wrong");
});

test("the same chain is perfect in Desvio when Deça is blocked", async () => {
  await practice("arc-lim-dec");
  for (const k of ["DEC", "ARN", "OUR", "CHA"]) select(k);
  expect(get("active")).toBeVisible();
  expect(get("area-DEC")).toHaveClass("closed");
  select("ULH");
  select("TME");
  expect(get("score")).toHaveTextContent("6 passos, o mínimo possível");
  expect(get("winTitle")).toHaveTextContent("Viagem perfeita!");
});

test("a custom neighbouring destination can still be selected directly", async () => {
  await practice("arn-lim");
  expect(get("active")).toBeVisible();
  select("LIM");
  expect(get("score")).toHaveTextContent("1 passo, o mínimo possível");
  expect(get("winTitle")).toHaveTextContent("Viagem perfeita!");
});

test("A new account clears old steps and ignores a late reply from the previous account", async () => {
  setPlayer("A");
  await ready();
  expect(play).toHaveBeenCalledWith("A", daily.day, false, "read", null, 0);
  let finish!: () => void;
  vi.mocked(play).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () =>
          resolve({
            status: "playing",
            picks: { ORD: true },
            path: ["COR", "ORD"],
            version: 1,
          });
      })
  );
  select("ORD");
  expect(get("game")).toHaveAttribute("aria-busy", "true");
  setPlayer("B");
  await ready();
  finish();
  await Promise.resolve();
  expect(get("regions").childElementCount).toBe(2);
  expect(get("journey")).toHaveTextContent(/^$/);
  expect(get("standingMode")).toHaveTextContent("Pré-temporada");
  get("easy").click();
  expect(get("forfeit")).toHaveAttribute("open");
  expect(get("regions").childElementCount).toBe(2);
  expect(play).toHaveBeenCalledTimes(3);
  setPlayer(null);
  await ready();
  expect(get("forfeit")).not.toHaveAttribute("open");
  expect(get("regions").childElementCount).toBe(2);
});

test("A previous day's link never submits moves to the championship", async () => {
  history.replaceState(null, "", "/liga/?rota=cor-vig&dia=2026-12-13");
  setPlayer("C");
  await ready();
  get("easy").click();
  expect(get("regions").childElementCount).toBe(51);
  select("ORD");
  expect(play).not.toHaveBeenCalled();
});
