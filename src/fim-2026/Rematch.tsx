import React, { useEffect, useState } from "react";
import { DateTime } from "luxon";
import { DailyScore } from "../domain/scoring";
import {
  compareDaily,
  DailyEntry,
  DuelOutcome,
  rematchMessage,
} from "./rematch";
import { AppInstallBanner } from "../components/AppInstallBanner";
import { path } from "./storage";
import { recordAnnualEvent } from "../lib/gameAnalytics";

type Props = { day: string; score: DailyScore };

export function Countdown({ day }: { day: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const tomorrow = DateTime.fromISO(day, { zone: "Europe/Madrid" }).plus({
    days: 1,
  });
  const seconds = Math.max(0, Math.ceil((tomorrow.toMillis() - now) / 1000));
  const clock = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    <span>
      Próxima comarca em <strong className="tabular-nums">{clock}</strong>
    </span>
  );
}

export function ShareDaily({
  day,
  score,
  outcome,
}: Props & { outcome: DuelOutcome }) {
  const [notice, setNotice] = useState<"copied" | "manual" | "">("");
  const message = rematchMessage(day, score, outcome);
  const content = message.text + "\n" + message.url;
  async function share() {
    setNotice("");
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Logaliza · A comarca de hoje",
          ...message,
        });
        recordAnnualEvent({ type: "rematch_share", method: "native" });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(content);
      recordAnnualEvent({ type: "rematch_share", method: "copy" });
      setNotice("copied");
    } catch {
      setNotice("manual");
    }
  }
  return (
    <div className="my-3">
      <button className="fim-action w-full" type="button" onClick={share}>
        {outcome === "solo"
          ? "Desafiar com a comarca de hoje"
          : "Partilhar a desforra"}
        <span aria-hidden="true">↗</span>
      </button>
      {notice === "copied" && (
        <p role="status">Mensagem copiada. Já podes partilhá-la!</p>
      )}
      {notice === "manual" && (
        <label>
          Copia a mensagem
          <textarea
            className="block w-full mt-2 p-2 rounded text-base text-slate-900 bg-white"
            rows={4}
            readOnly
            value={content}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      )}
    </div>
  );
}

export function DailyWelcome({
  entry,
  day,
}: {
  entry: DailyEntry;
  day: string;
}) {
  return (
    <div className="mt-2 px-3 py-2 text-sm rounded-lg bg-teal-50 text-teal-950 dark:bg-slate-800 dark:text-teal-50">
      <strong>
        {entry.kind === "special"
          ? "As 40 do ano · A comarca de hoje"
          : entry.day === day
          ? "Aceitache a desforra! Comparamos as tentativas no fim."
          : "A desforra era doutro dia. Hoje há umha nova comarca."}
      </strong>{" "}
      Tés quatro tentativas. A seta e a distáncia ajudam-che a chegar mais
      perto.
    </div>
  );
}

export function DailyReturn({
  entry,
  day,
  score,
}: Props & { entry: DailyEntry }) {
  const against = entry.kind === "rematch" && entry.day === day;
  return (
    <section
      className="fim-cover rounded-xl border border-teal-700/30 p-4 mt-3 text-center"
      aria-label="Continuar no Logaliza"
    >
      <h2 className="text-lg font-bold">
        {against
          ? compareDaily(score, entry.mark)
          : entry.kind === "special" && entry.outcome !== "solo"
          ? "Como foi a desforra?"
          : "E amanhá, voltamos a jogar?"}
      </h2>
      <ShareDaily
        day={day}
        score={score}
        outcome={entry.kind === "special" ? entry.outcome : "solo"}
      />
      <Countdown day={day} />
      <p className="my-2 text-sm">
        Cada dia, umha foto ou um áudio. Há também bónus de escudos, mapas e
        concelhos.
      </p>
      {day.startsWith("2026-12-") && (
        <p className="font-bold text-sm">
          O 1 de janeiro começa um novo campeonato mensal. Começamos todos de
          zero!
        </p>
      )}
      {import.meta.env.VITE_FIM_2026_REVIEW !== "1" && <AppInstallBanner />}
      {entry.kind === "special" && (
        <a
          className="mt-2 inline-flex items-center min-h-[44px] underline"
          href={path}
        >
          Voltar às 40 do ano
        </a>
      )}
    </section>
  );
}
