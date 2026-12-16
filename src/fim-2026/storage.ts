import { gameStorageKey } from "../domain/gameStorage";

// These constants are also used by the daily game, without loading the quiz.
export const total = 40;
export const path = "/fim-2026/";
export const edition =
  import.meta.env.VITE_FIM_2026_STAGING === "1" ? "review" : "2026";
export const progressKey = (userId?: string) =>
  gameStorageKey(edition === "review" ? "fim-2026-review" : "fim-2026", userId);

export type Progress = {
  answers: number[];
  rival?: string;
  revealed?: boolean;
  name?: string;
  revision?: number;
};

export function validPicks(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length <= total &&
    value.every((pick) => Number.isInteger(pick) && pick >= 0 && pick <= 3)
  );
}

export function readProgress(userId?: string): Progress {
  try {
    const saved = JSON.parse(
      localStorage.getItem(progressKey(userId)) ?? "null"
    );
    if (validPicks(saved?.answers)) {
      return {
        answers: saved.answers,
        revision: Number.isSafeInteger(saved.revision)
          ? saved.revision
          : undefined,
        rival: typeof saved.rival === "string" ? saved.rival : undefined,
        revealed: saved.revealed === true && saved.answers.length > 0,
        name: typeof saved.name === "string" ? saved.name : undefined,
      };
    }
  } catch {
    /* Missing or unreadable local storage must not block play. */
  }
  return { answers: [] };
}

export function saveProgress(progress: Progress, userId?: string) {
  try {
    localStorage.setItem(progressKey(userId), JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
