import React from "react";
import type { DailyScore } from "../domain/scoring";
import { AppInstallBanner } from "../components/AppInstallBanner";
import { Countdown, ShareDaily } from "./Rematch";
import { dailyLink, DuelOutcome } from "./rematch";

const prompt = {
  won: "Ganhache nas 40. E no Logaliza de hoje?",
  lost: "Queres a desforra? A ver quem acerta em menos tentativas!",
  tie: "Desempatamos com a comarca de hoje?",
  solo: "De que comarca é esta pista?",
};

export function DailyTeaser({
  day,
  score,
  outcome,
  children,
}: {
  day: string;
  score: DailyScore;
  outcome: DuelOutcome;
  children: React.ReactNode;
}) {
  return (
    <section className="fim-today" aria-labelledby="fim-today-title">
      <div className="fim-kicker">Logaliza diário · Fora do marcador</div>
      {score.completed ? (
        <>
          <h2 id="fim-today-title">Hoje já jogache. Amanhá há mais!</h2>
          <p>
            <Countdown day={day} />
          </p>
          <ShareDaily day={day} score={score} outcome={outcome} />
          <a className="fim-see-today" href={dailyLink(outcome)}>
            Ver o meu resultado de hoje →
          </a>
          {import.meta.env.VITE_FIM_2026_REVIEW !== "1" && <AppInstallBanner />}
        </>
      ) : (
        <>
          <h2 id="fim-today-title">E a 41, sabes?</h2>
          <p>{prompt[outcome]}</p>
          {children}
          <p>
            Descobre a comarca em quatro tentativas. A 41 muda todos os dias.
          </p>
          <a className="fim-action w-full" href={dailyLink(outcome)}>
            Jogar o Logaliza de hoje <span aria-hidden="true">→</span>
          </a>
          <small>Grátis · Sem registo</small>
        </>
      )}
    </section>
  );
}
