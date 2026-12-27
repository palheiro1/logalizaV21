import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { existsSync } from "node:fs";
import { Quiz } from "./Quiz";
import { decodeDuel, encodeDuel, nickname, score } from "./duel";
import { images } from "./images";
import { questions } from "./questions";
import { progressKey, readProgress, saveProgress, total } from "./storage";

const correct = questions.map((q) => q.correct);
const rivalPicks = correct.map((choice, i) =>
  i % 2 ? choice : (choice + 1) % 4
);
const token = encodeDuel("Brais", rivalPicks);

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("keeps the question order, reviewed answer key and images of all 40 questions", () => {
  expect(questions).toHaveLength(total);
  expect(correct.map((i) => "ABCD"[i]).join("")).toBe(
    "ABADDCCCCD" + "ACDCADBADD" + "DDBCDCABCB" + "ABDDCDABDD"
  );
  expect(images).toHaveLength(total);
  questions.forEach((question, i) => {
    expect(new Set(question.options).size).toBe(4);
    expect(question.prompt).toBeTruthy();
    expect(images[i].alt).toBeTruthy();
    const src = images[i].src;
    expect(
      existsSync(src.startsWith("/src/") ? "." + src : "public" + src),
      src
    ).toBe(true);
  });
  expect(images[30].src).toContain("seabra");
  expect(images[31].src).toContain("marinha");
});

test("question 8 counts all four comarcas along the Eu for both players", () => {
  const eu = questions[7];
  expect(eu.prompt).toBe("Por quantas comarcas passa?");
  expect(eu.explanation).toMatch(
    /^O Eu passa polo Burom.*Terra Chá.*Marinha.*Terra de Návia-Eu\.$/
  );
  expect(eu.options[eu.correct]).toBe("4");
  const firstSeven = correct.slice(0, 7);
  expect(score([...firstSeven, eu.options.indexOf("4")])).toBe(8);
  expect(score([...firstSeven, eu.options.indexOf("3")])).toBe(7);
});

test("the invitation carries the choices, handles Unicode and rejects damaged links", () => {
  for (const name of [
    "Xoán 𐐷",
    "Vítor d’Arousa",
    "É",
    "",
    "a".repeat(90),
    "⌘".repeat(22),
  ]) {
    const encoded = encodeDuel(name, rivalPicks);
    expect(encoded).toMatch(/^[a-zA-Z0-9_-]+$/);
    expect(decodeDuel(encoded)).toEqual({
      name: nickname(name) || "Rival",
      answers: rivalPicks,
    });
  }
  expect(decodeDuel(encodeDuel("A\n\u202eB", correct))?.name).toBe("AB");
  expect(() => encodeDuel("Alba", [0])).toThrow();
  expect(() => encodeDuel("Alba", [...correct.slice(1), 4])).toThrow();
  for (const bad of [
    token.slice(0, -2),
    token + "a",
    "!",
    "ABC",
    token.slice(0, 6) + "Z" + token.slice(7),
  ]) {
    expect(decodeDuel(bad)).toBeNull();
  }
  expect(score(rivalPicks, 1)).toBe(0);
  expect(score(rivalPicks, 2)).toBe(1);
  expect(score(rivalPicks)).toBe(20);
});

test("the cover uses the illustrated map and has an accessible zoom control", () => {
  render(<Quiz hash="" />);
  const cover = screen.getByRole("button", { name: "Ampliar mapa da Galiza" });
  const src = within(cover)
    .getByAltText("Mapa ilustrado das comarcas da Galiza")
    .getAttribute("src");
  expect(src).toBe("/fim-2026-mapa.jpg");
  expect(existsSync("public" + src)).toBe(true);
  expect(readProgress().answers).toEqual([]);
});

test("credits Galeguia on the cover and result, outside questions and reviews", () => {
  saveProgress({ answers: correct.slice(0, 39) });
  const events = vi.fn();
  render(<Quiz hash="" onEvent={events} />);
  const base =
    "https://www.galeguia.app/agal/?utm_source=logaliza&utm_medium=referral&utm_campaign=as40&utm_content=";
  const challenge = () =>
    screen.queryByRole("link", { name: /Mais quatro perguntas/ });
  const credit = () => screen.queryByText("Galeguia");
  expect(credit()?.closest("a")).toHaveAttribute(
    "href",
    base + "assinatura_capa"
  );
  expect(challenge()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Continuar a partida" }));
  expect(credit()).toBeNull();
  choose(correct[39]);
  advance(true);
  expect(credit()?.closest("footer")).toHaveTextContent("Feito por Galeguia");
  expect(credit()?.closest("a")).toHaveAttribute(
    "href",
    base + "assinatura_resultado"
  );
  expect(challenge()).toHaveAttribute("href", base + "resultado#reto");
  expect(challenge()).toHaveAttribute("rel", "noopener");
  expect(challenge()).toHaveAttribute("target", "_blank");
  fireEvent.click(challenge()!);
  expect(events).toHaveBeenLastCalledWith({
    type: "fim_galeguia_click",
    placement: "challenge",
  });
  fireEvent.click(credit()!);
  expect(events).toHaveBeenLastCalledWith({
    type: "fim_galeguia_click",
    placement: "credit_result",
  });
  expect(readProgress().answers).toEqual(correct);
  fireEvent.click(screen.getByRole("button", { name: /^Pergunta 1,/ }));
  expect(credit()).toBeNull();
  expect(challenge()).toBeNull();
});

function choose(i: number) {
  const button = screen.getByRole("button", {
    name: new RegExp("^" + "ABCD"[i] + " "),
  });
  fireEvent.click(button);
  expect(button).toBeDisabled();
}

function advance(last = false) {
  fireEvent.click(
    screen.getByRole("button", { name: last ? "Ver resultado" : "Seguinte" })
  );
}

test("two players finish, send back their own answers and review without replaying", async () => {
  const copy = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText: copy } });
  const a = render(<Quiz userId="A" hash="" />);
  fireEvent.click(screen.getByRole("button", { name: "Começar a jogar" }));
  for (let i = 0; i < total; ++i) {
    choose(rivalPicks[i]);
    advance(i === total - 1);
  }
  expect(screen.getByText(/de 40 acertos/)).toHaveTextContent(
    "20 de 40 acertos"
  );
  fireEvent.change(screen.getByLabelText(/teu nome/), {
    target: { value: "Brais" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Copiar ligaçom" }));
  await screen.findByText(/Ligaçom copiada/);
  const challenge = new URL(copy.mock.calls[0][0]);
  expect(challenge.pathname).toBe("/fim-2026/");
  expect(challenge.hash).toBe("#reto=" + token);
  a.unmount();

  const b = render(<Quiz hash={challenge.hash} />);
  expect(screen.getByText(/desafia-te/)).toHaveTextContent("Brais desafia-te");
  fireEvent.click(screen.getByRole("button", { name: "Aceitar o desafio" }));
  expect(screen.queryByText(/marcou/)).toBeNull();
  expect(screen.getByText("Brais").parentElement).toHaveTextContent(
    "Ti0–0Brais"
  );
  choose(0);
  expect(screen.getByRole("status")).toHaveTextContent("Brais marcou B");
  expect(
    screen.getByText("Brais", { selector: ".fim-score bdi" }).parentElement
  ).toHaveTextContent("Ti1–0Brais");
  expect(readProgress().answers).toEqual([0]);
  b.unmount();

  const resume = render(<Quiz hash="" autoStart />);
  expect(screen.getByRole("status")).toHaveTextContent("Brais marcou B");
  advance();
  for (let i = 1; i < total; ++i) {
    expect(screen.queryByText(/marcou/)).toBeNull();
    choose(correct[i]);
    const round = within(screen.getByRole("status"));
    expect(round.getByText(/marcou/)).toHaveTextContent(
      "Brais marcou " + "ABCD"[rivalPicks[i]]
    );
    expect(
      screen.getByText("Brais", { selector: ".fim-score bdi" }).parentElement
    ).toHaveTextContent(
      "Ti" + (i + 1) + "–" + Math.floor((i + 1) / 2) + "Brais"
    );
    advance(i === total - 1);
  }
  expect(
    screen.getByRole("heading", { name: "Ganhache o duelo!" })
  ).toBeVisible();
  expect(readProgress().answers).toEqual(correct);
  expect(readProgress("A").answers).toEqual(rivalPicks);
  fireEvent.change(screen.getByLabelText(/teu nome/), {
    target: { value: "Uxía" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Copiar ligaçom" }));
  await screen.findByText(/Ligaçom copiada/);
  resume.unmount();

  const reply = new URL(copy.mock.calls[1][0]);
  expect(decodeDuel(reply.hash.slice(6))).toEqual({
    name: "Uxía",
    answers: correct,
  });
  render(<Quiz userId="A" hash={reply.hash} />);
  expect(screen.getByRole("heading", { name: "Ganhou Uxía!" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Pergunta 1, erro" }));
  expect(screen.getByRole("status")).toHaveTextContent("Uxía marcou A");
  expect(screen.getByRole("button", { name: /^A 132 km/ })).toBeDisabled();
  advance();
  expect(
    screen.getByText("Uxía", { selector: ".fim-score bdi" }).parentElement
  ).toHaveTextContent("Ti1–2Uxía");
  expect(readProgress("A").answers).toEqual(rivalPicks);
}, 20000);

test("invalid links and broken storage never lock the player out, and a tie can be shared manually", () => {
  localStorage.setItem(progressKey(), JSON.stringify({ answers: [42] }));
  const game = render(<Quiz hash="#reto=broken" />);
  expect(screen.getByRole("alert")).toHaveTextContent(/nom é válida/);
  fireEvent.click(screen.getByRole("button", { name: "Começar a jogar" }));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  choose(0);
  expect(screen.getByText(/Nom puidemos guardar/)).toBeVisible();
  expect(readProgress().answers).toEqual([]);
  game.unmount();
  vi.restoreAllMocks();
  saveProgress({ answers: rivalPicks });
  render(<Quiz hash={"#reto=" + token} />);
  expect(screen.getByRole("heading", { name: "Empate!" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Copiar ligaçom" }));
  expect(
    screen.getByLabelText<HTMLInputElement>("Copia a ligaçom do desafio").value
  ).toContain("#reto=");
});

test("a later challenge preserves every locked choice and an interrupted tab cannot undo completion", () => {
  saveProgress({ answers: [2, 3], rival: token });
  render(<Quiz hash={"#reto=" + encodeDuel("Iria", correct)} />);
  fireEvent.click(screen.getByRole("button", { name: "Continuar a partida" }));
  expect(
    screen.getByRole("heading", { name: /Pergunta 3 de 40/ })
  ).toBeVisible();
  expect(readProgress().answers).toEqual([2, 3]);
  expect(decodeDuel(readProgress().rival)?.name).toBe("Iria");
  saveProgress({ answers: correct });
  fireEvent.click(screen.getByRole("button", { name: /^A É pequena/ }));
  expect(readProgress().answers).toEqual(correct);
  expect(screen.getByRole("heading", { name: "Empate!" })).toBeVisible();
});

test("mobile sharing sends only the chosen name and moves, without the rival, final score or account ID", async () => {
  saveProgress({ answers: correct, rival: token }, "my-private-user-id");
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });
  render(<Quiz userId="my-private-user-id" hash="" />);
  fireEvent.change(screen.getByLabelText(/teu nome/), {
    target: { value: "  Roi " },
  });
  fireEvent.click(screen.getByRole("button", { name: "Partilhar desafio" }));
  expect(share).toHaveBeenCalledOnce();
  const data = share.mock.calls[0][0];
  expect(data.text).toBe(
    "Desafio-te a jogar «As 40 do ano» do Logaliza. A ver quem acerta mais!"
  );
  const url = new URL(data.url);
  expect(url.pathname).toBe("/fim-2026/");
  expect(url.search).toBe("");
  expect(decodeDuel(url.hash.substring(6))).toEqual({
    name: "Roi",
    answers: correct,
  });
  expect(JSON.stringify(data)).not.toMatch(/Brais|my-private-user-id|40 de 40/);
});

test("retries a missing visual clue and keeps the previous choices", () => {
  saveProgress({ answers: correct.slice(0, 30) });
  render(<Quiz hash="" autoStart />);
  const picture = screen.getByRole("img", { name: /Silhueta/ });
  fireEvent.error(picture);
  expect(screen.getByRole("status")).toHaveTextContent("Silhueta");
  fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
  expect(screen.getByRole("img", { name: /Silhueta/ })).toHaveAttribute(
    "src",
    images[30].src + "?retry=1"
  );
  choose(0);
  expect(readProgress().answers).toEqual(correct.slice(0, 31));
});

test("friend challenges in the offline edition exchange codes instead of sending a local path", async () => {
  saveProgress({ answers: correct });
  const copy = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText: copy } });
  render(<Quiz hash="" offline />);
  expect(screen.queryByRole("link", { name: /Galeguia/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Copiar código" }));
  await screen.findByText(/Código copiado/);
  expect(copy.mock.calls[0][0]).toBe("#reto=" + encodeDuel("", correct));
});

test.each([6, 27, 28, 33, 34])(
  "keeps image %i local with attribution outside the photo",
  (number) => {
    const photo = images[number - 1];
    saveProgress({ answers: correct.slice(0, number - 1) });
    for (const offline of [false, true]) {
      const app = render(<Quiz hash="" autoStart offline={offline} />);
      const image = screen.getByRole("img", { name: photo.alt });
      expect(photo.src).toMatch(/^\/fim-2026\//);
      expect(image).toHaveAttribute("src", photo.src);
      expect(image.closest("figure")?.querySelector("a")).toBeNull();
      expect(screen.getByText(photo.credit!.author)).not.toBeVisible();
      expect(screen.getByText(photo.credit!.author)).toHaveAttribute(
        "href",
        photo.credit!.page
      );
      app.unmount();
    }
  }
);

test("the last clue shows the local coastal photograph and labels the nearby village", () => {
  saveProgress({ answers: correct.slice(0, 39) });
  for (const offline of [false, true]) {
    const app = render(<Quiz hash="" autoStart offline={offline} />);
    const image = screen.getByRole("img", { name: /Santo André de Teixido/ });
    expect(image).toHaveAttribute("src", "/images/comarcas/ort/ortegal5.jpg");
    const figure = image.closest("figure")!;
    expect(figure).toHaveTextContent("Santo André de Teixido, na mesma serra");
    expect(figure.querySelector("a")).toBeNull();
    app.unmount();
  }
});

test("the historical map is available for direct review without playing or changing progress", () => {
  saveProgress({ answers: [1, 0] });
  render(<Quiz hash="" example={{ answers: correct, question: 28 }} />);
  expect(
    screen.getByRole("img", { name: /Carta Geométrica de Galicia/ })
  ).toHaveAttribute("src", "/fim-2026/carta-1845.jpg");
  expect(
    screen.getByText(/O mapa da Galiza do que somos herdeiras/)
  ).toBeVisible();
  expect(screen.getByRole("button", { name: /^B A torre/ })).toBeDisabled();
  advance();
  expect(
    screen.getByText(
      "Qual destas construçons acompanha boa parte da depressom?"
    )
  ).toBeVisible();
  expect(readProgress().answers).toEqual([1, 0]);
});

test("the long nickname uses the compact layout including after a duel reveal", () => {
  saveProgress({ answers: correct.slice(0, 14), rival: token });
  render(<Quiz hash="" autoStart />);
  const answer = screen.getByRole("button", { name: /^A A Desenterramortos/ });
  expect(answer.parentElement).toHaveClass("fim-wide-word");
  choose(0);
  expect(answer).toHaveTextContent("A Desenterramortos");
  expect(answer.parentElement).toHaveClass("fim-wide-word");
});

test("uses a profile's name only as an editable suggestion and respects an anonymous share", async () => {
  saveProgress({ answers: correct }, "A");
  const copy = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText: copy } });
  const events = vi.fn();
  const view = render(
    <Quiz userId="A" profileName="Uxía" hash="" onEvent={events} />
  );
  expect(screen.getByLabelText(/teu nome/)).toHaveValue("Uxía");
  fireEvent.change(screen.getByLabelText(/teu nome/), {
    target: { value: "" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Copiar ligaçom" }));
  await screen.findByText(/Ligaçom copiada/);
  expect(events).toHaveBeenCalledWith({ type: "fim_share", method: "copy" });
  expect(decodeDuel(new URL(copy.mock.calls[0][0]).hash.slice(6))?.name).toBe(
    "Rival"
  );
  view.unmount();
  render(<Quiz userId="A" profileName="Novo nome" hash="" />);
  expect(screen.getByLabelText(/teu nome/)).toHaveValue("");
});

test("records an accepted challenge, first answer and a pause without sending a name or answer", () => {
  const events = vi.fn();
  render(<Quiz hash={"#reto=" + token} onEvent={events} />);
  fireEvent.click(screen.getByRole("button", { name: "Aceitar o desafio" }));
  choose(0);
  advance();
  fireEvent(window, new Event("pagehide"));
  fireEvent(window, new Event("pagehide"));
  expect(events.mock.calls.flat()).toEqual([
    { type: "fim_challenge_open", completed: false },
    { type: "fim_challenge_accept", completed: false },
    { type: "fim_start", duel: true },
    { type: "fim_pause", question: 2 },
  ]);
});

test("counts the last answer only on play, skips cancelled shares and never re-counts a review", async () => {
  saveProgress({ answers: correct.slice(0, 39) });
  const share = vi
    .fn()
    .mockRejectedValue(new DOMException("cancelled", "AbortError"));
  vi.stubGlobal("navigator", { share });
  const events = vi.fn();
  const game = render(<Quiz hash="" autoStart onEvent={events} />);
  choose(correct[39]);
  advance(true);
  fireEvent.click(screen.getByRole("button", { name: "Partilhar desafio" }));
  expect(share).toHaveBeenCalledOnce();
  game.unmount();
  render(<Quiz hash="" onEvent={events} />);
  expect(events.mock.calls.flat()).toEqual([
    { type: "fim_complete", score: 40, duel: false },
  ]);
});
