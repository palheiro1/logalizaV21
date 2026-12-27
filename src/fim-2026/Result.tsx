import React, { useState } from "react";
import { encodeDuel, nameLimit, nickname, Rival, score } from "./duel";
import { questions } from "./questions";
import { galeguiaUrl } from "../components/GaleguiaCredit";
import { path, total } from "./storage";
import type { AnnualEvent } from "../lib/gameAnalytics";
import type { DuelOutcome } from "./rematch";

type ResultProps = {
  heading: React.RefObject<HTMLHeadingElement>;
  answers: number[];
  rival: Rival | null;
  name: string;
  offline: boolean;
  onEvent?: (event: AnnualEvent) => void;
  setName: (name: string) => void;
  rememberName: (name: string) => void;
  onReview: (index: number) => void;
  renderDaily?: (outcome: DuelOutcome) => React.ReactNode;
};

export function Result({
  heading,
  answers,
  rival,
  name,
  setName,
  rememberName,
  onReview,
  offline,
  onEvent,
  renderDaily,
}: ResultProps) {
  const [notice, setNotice] = useState<"copied" | "manual" | "">("");
  const points = score(answers);
  const opponent = rival ? score(rival.answers) : 0;
  const title = rival
    ? points === opponent
      ? "Empate!"
      : points > opponent
      ? "Ganhache o duelo!"
      : "Ganhou " + rival.name + "!"
    : points === total
    ? "Pleno!"
    : "Chegache à meta!";
  const code = "#reto=" + encodeDuel(name, answers);
  const challenge = offline ? code : location.origin + path + code;
  const supportsShare = !offline && typeof navigator.share === "function";
  async function share(native: boolean) {
    setNotice("");
    rememberName(nickname(name));
    if (native) {
      try {
        await navigator.share({
          title: "As 40 do ano · Logaliza 2026",
          text: "Desafio-te a jogar «As 40 do ano» do Logaliza. A ver quem acerta mais!",
          url: challenge,
        });
        onEvent?.({ type: "fim_share", method: "native" });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(challenge);
      onEvent?.({ type: "fim_share", method: "copy" });
      setNotice("copied");
    } catch {
      setNotice("manual");
    }
  }

  return (
    <section className="fim-card fim-results">
      <div className="fim-finish">
        <p className="fim-kicker">As 40 do ano · 2026</p>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {rival ? (
          <div className="fim-final-score">
            <span>Ti</span>
            <strong>{points}</strong>–<strong>{opponent}</strong>
            <bdi>{rival.name}</bdi>
          </div>
        ) : (
          <p className="fim-solo-score">
            <strong>{points}</strong> de {total} acertos
          </p>
        )}
      </div>
      <div className="fim-body">
        <h2>Desafia as tuas amizades</h2>
        <p>
          {offline ? (
            "Partilha o código com quem tenha umha cópia deste jogo. Poderá colá-lo no campo de desafios."
          ) : rival ? (
            <>
              Envia a tua ligaçom a <bdi>{rival.name}</bdi> para comparar as
              partidas ou a quem quiseres desafiar.
            </>
          ) : (
            "Quem aceitar o desafio verá as tuas respostas umha a umha, depois de jogar cada pergunta."
          )}
        </p>
        <label htmlFor="fim-name">
          O teu nome no desafio <span>(opcional)</span>
        </label>
        <input
          id="fim-name"
          value={name}
          maxLength={nameLimit}
          autoComplete="off"
          placeholder="Rival"
          onChange={(event) => {
            setName(event.target.value);
            setNotice("");
          }}
        />
        <div className="fim-sharing">
          {supportsShare && (
            <button className="fim-action" onClick={() => share(true)}>
              Partilhar desafio
            </button>
          )}
          <button
            className={supportsShare ? "fim-copy" : "fim-action"}
            onClick={() => share(false)}
          >
            {offline ? "Copiar código" : "Copiar ligaçom"}
          </button>
        </div>
        {notice === "copied" && (
          <p role="status" className="fim-yes">
            {offline ? "Código copiado." : "Ligaçom copiada."} Já podes enviar o
            desafio!
          </p>
        )}
        {notice === "manual" && (
          <label role="status">
            {offline
              ? "Copia o código do desafio"
              : "Copia a ligaçom do desafio"}
            <input
              value={challenge}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>
        )}

        {!offline && (
          <a
            className="fim-galeguia"
            href={galeguiaUrl("reto")}
            target="_blank"
            rel="noopener"
            referrerPolicy="origin"
            onClick={() =>
              onEvent?.({ type: "fim_galeguia_click", placement: "challenge" })
            }
          >
            <span>
              <strong>Mais quatro perguntas na Galeguia</strong>
              <small>Joga sem conta, fora do marcador.</small>
            </span>
            <span aria-hidden="true">↗</span>
          </a>
        )}

        {!offline &&
          renderDaily?.(
            !rival
              ? "solo"
              : points === opponent
              ? "tie"
              : points > opponent
              ? "won"
              : "lost"
          )}
        <div className="fim-recap">
          <h2>As tuas respostas</h2>
          <p>
            Escolhe um número para rever a pergunta{rival && " e o marcador"}.
          </p>
          <div className="fim-grid">
            {questions.map(({ correct }, i) => {
              const right = answers[i] === correct;
              return (
                <button
                  key={i}
                  onClick={() => onReview(i)}
                  className={right ? "fim-right" : "fim-wrong"}
                  aria-label={`Pergunta ${i + 1}, ${right ? "acerto" : "erro"}`}
                >
                  {i + 1}
                  <small>{right ? "✓" : "×"}</small>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
