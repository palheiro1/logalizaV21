import { DailyScore } from "../domain/scoring";

export type DuelOutcome = "won" | "lost" | "tie" | "solo";
export type DailyEntry =
  | { kind: "special"; outcome: DuelOutcome }
  | { kind: "rematch"; day: string; mark: number | null };

export function dailyLink(outcome: DuelOutcome) {
  return "/?de=fim-2026" + (outcome === "solo" ? "" : "&duelo=" + outcome);
}

export function dailyEntry(search = location.search): DailyEntry | null {
  const params = new URLSearchParams(search);
  if (params.get("de") === "fim-2026") {
    const duel = params.get("duelo");
    const outcome =
      duel === "won" || duel === "lost" || duel === "tie" ? duel : "solo";
    return { kind: "special", outcome };
  }
  if (params.get("de") !== "desforra") return null;
  const day = params.get("dia") ?? "";
  const mark = params.get("marca") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^[1-4x]$/.test(mark)) return null;
  return { kind: "rematch", day, mark: mark === "x" ? null : Number(mark) };
}

const opening = {
  won: "Ganhei nas 40. Queres a desforra?",
  lost: "Nas 40 ganhache tu. Agora quero a desforra!",
  tie: "Empatamos nas 40. Desempatamos no Logaliza?",
  solo: "Desafio-te ao Logaliza de hoje!",
};

export function rematchMessage(
  day: string,
  score: DailyScore,
  outcome: DuelOutcome
) {
  const mark = score.won ? score.triesCount : "x";
  const result = score.won
    ? "Acertei a comarca à " + mark + ".ª tentativa. E ti?"
    : "A comarca de hoje escapou-me. Consegues descobri-la?";
  return {
    text: opening[outcome] + " " + result,
    url: location.origin + "/?de=desforra&dia=" + day + "&marca=" + mark,
  };
}

export function compareDaily(score: DailyScore, mark: number | null) {
  const own = score.won ? score.triesCount : null;
  const result =
    own === mark
      ? "Empate!"
      : own !== null && (mark === null || own < mark)
      ? "Ganhache a desforra!"
      : "Ganhou o teu rival!";
  return result + " Ti " + (own ?? "×") + "/4 · Rival " + (mark ?? "×") + "/4";
}
