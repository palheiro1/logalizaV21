import React, { useEffect, useState } from "react";
import { getDistance, getCompassDirection, getRhumbLineBearing } from "geolib";
import { BrandWordmark } from "../components/BrandWordmark";
import { GaleguiaCredit } from "../components/GaleguiaCredit";
import { dailyImagePath, getCountryName } from "../domain/countries";
import { getDirectionEmoji, formatDistance } from "../domain/geography";
import { loadAllGuesses, saveGuesses } from "../domain/guess";
import { calculateDailyScore, MAX_TRY_COUNT } from "../domain/scoring";
import { countries } from "../environment";
import { reviewPhoto } from "./reviewRotation";
import { DailyTeaser } from "./DailyTeaser";
import { dailyEntry, DuelOutcome } from "./rematch";
import { DailyReturn, DailyWelcome } from "./Rematch";
import { useGalicianDay } from "./useGalicianDay";

function ReviewPhoto({ day }: { day: string }) {
  const { country, imageNumber } = reviewPhoto(day);
  return (
    <div className="fim-today-photo">
      <img
        alt="Pista visual da comarca de hoje"
        src={dailyImagePath(country, imageNumber)}
      />
    </div>
  );
}

export function ReviewDailyCard({ outcome }: { outcome: DuelOutcome }) {
  const day = useGalicianDay();
  const [history, setHistory] = useState(() => loadAllGuesses());
  useEffect(() => {
    const refresh = () => setHistory(loadAllGuesses());
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return (
    <DailyTeaser
      day={day}
      outcome={outcome}
      score={calculateDailyScore(history[day] ?? [], false, false)}
    >
      <ReviewPhoto day={day} />
    </DailyTeaser>
  );
}

// A guest-only test of the handoff. No accounts, leaderboard, analytics,
// recording catalogue or writes to Logaliza's services in this page.
export function ReviewDaily() {
  const day = useGalicianDay();
  return <PhotoRound key={day} day={day} />;
}

function PhotoRound({ day }: { day: string }) {
  const entry = dailyEntry() ?? { kind: "special", outcome: "solo" };
  const { country } = reviewPhoto(day);
  const [choice, setChoice] = useState("");
  const [guesses, setGuesses] = useState(() => loadAllGuesses()[day] ?? []);
  const score = calculateDailyScore(guesses, false, false);
  function guess(event: React.FormEvent) {
    event.preventDefault();
    const pick = countries.find((c) => c.code === choice);
    if (!pick || score.completed) return;
    const updated = [
      ...guesses,
      {
        name: getCountryName("pt", pick),
        distance: getDistance(pick, country),
        direction: getCompassDirection(
          pick,
          country,
          (from, to) => Math.round(getRhumbLineBearing(from, to) / 45) * 45
        ),
      },
    ];
    setGuesses(updated);
    saveGuesses(day, updated);
    setChoice("");
  }
  return (
    <main className="fim-game fim-cover">
      <div className="fim-shell">
        <header className="fim-header">
          <a href="/fim-2026/">
            <BrandWordmark />
          </a>
          <a href="/fim-2026/">As 40 do ano ↗</a>
        </header>
        <section className="fim-card fim-body">
          <p className="fim-kicker">Prova · Sem pontos para o campeonato</p>
          <h1 className="font-serif font-bold text-2xl mt-1">
            A comarca de hoje
          </h1>
          {!score.completed && <DailyWelcome entry={entry} day={day} />}
          <ReviewPhoto day={day} />
          <ol aria-live="polite">
            {guesses.map((item, i) => (
              <li
                className="flex items-center justify-between p-2 mb-1 rounded bg-teal-50 text-teal-950"
                key={i}
              >
                <strong>
                  {i + 1}. {item.name}
                </strong>
                <span>
                  {formatDistance(item.distance, "km")}{" "}
                  {getDirectionEmoji(item)}
                </span>
              </li>
            ))}
          </ol>
          {score.completed ? (
            <>
              <h2 className="mt-4">
                {score.won ? "Acertache!" : "Esgotache as tentativas."}{" "}
                {getCountryName("pt", country)}
              </h2>
              <DailyReturn entry={entry} day={day} score={score} />
            </>
          ) : (
            <form onSubmit={guess}>
              <label htmlFor="review-country" className="font-bold">
                Tentativa {guesses.length + 1} de {MAX_TRY_COUNT}
              </label>
              <select
                id="review-country"
                className="block p-3 w-full rounded border my-3 bg-white text-slate-950"
                value={choice}
                onChange={(e) => setChoice(e.target.value)}
              >
                <option value="">Escolhe umha comarca…</option>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {getCountryName("pt", c)}
                  </option>
                ))}
              </select>
              <button
                className="fim-action w-full disabled:opacity-50"
                disabled={!choice}
              >
                Adivinhar
              </button>
            </form>
          )}
        </section>
        <footer className="fim-foot">
          <GaleguiaCredit />
        </footer>
      </div>
    </main>
  );
}
