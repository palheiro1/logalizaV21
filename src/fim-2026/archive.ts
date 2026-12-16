import { galicianCountryNames } from "../domain/comarcas.name.co";
import { loadAllGuesses } from "../domain/guess";
import { calculateDailyScore } from "../domain/scoring";

// Fixed archive, independent of changes to future rotations. Only the exact
// photographs shown in the quiz count, never alternative images or audio days.
export const archive: Record<number, [string, ...string[]]> = {
  1: ["ARC", "07-22"],
  2: ["ARN", "07-24"],
  3: ["BAL", "07-27"],
  4: ["BAM", "03-04", "06-27"],
  5: ["CND", "03-13", "08-25"],
  7: ["ANC", "05-29"],
  8: ["BUR", "01-18"],
  9: ["MON", "01-27", "08-10", "09-21"],
  10: ["MAS", "07-31"],
  12: ["MUR", "07-01"],
  13: ["TAV", "04-05", "08-28"],
  14: ["COM", "03-26", "11-21"],
  16: ["SAR", "06-13"],
  18: ["MOR", "04-11", "06-22"],
  19: ["COU", "05-28"],
  20: ["TCH", "02-09", "09-05"],
  21: ["TME", "08-17", "09-15", "11-02"],
  22: ["EUM", "03-14"],
  23: ["ORD", "03-07"],
  24: ["TRA", "02-16"],
  25: ["VDO", "07-18"],
  26: ["RIB", "08-18"],
  30: ["CEL", "05-26", "07-21"],
  36: ["VDO", "05-04"],
  37: ["CAR", "07-03", "09-26"],
  38: ["BEZ", "03-05", "08-16"],
  39: ["TCA", "03-02"],
  40: ["ORT", "02-27", "08-09", "10-04"],
};

export function memoryFor(number: number, userId?: string) {
  const match = archive[number];
  if (!match) return null;
  const [code, ...dates] = match;
  const days = dates.reverse().map((date) => "2026-" + date);
  const comarca = galicianCountryNames[code];
  try {
    const history = loadAllGuesses(userId);
    for (const day of days) {
      if (!Array.isArray(history[day])) continue;
      const score = calculateDailyScore(history[day], false, false);
      if (score.completed)
        return { day, comarca, tries: score.won ? score.triesCount : null };
    }
  } catch {
    // Older, unreadable or inaccessible history must never interrupt a duel.
  }
  return { day: days[0], comarca, tries: null };
}

export function dateLabel(day: string) {
  return new Date(day + "T12:00:00Z").toLocaleDateString("pt-PT", {
    timeZone: "Europe/Madrid",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
