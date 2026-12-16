import { supabase } from "../lib/supabase";
import { Database } from "../types/database";
import { edition, Progress } from "./storage";

type Row = Database["public"]["Tables"]["fim_2026_progress"]["Row"];
export type GameRepository = {
  read: (id: string) => Promise<Progress | null>;
  write: (
    id: string,
    value: Progress,
    revision?: number
  ) => Promise<Progress | null>;
};

function unpack(row: Row): Progress {
  return {
    answers: row.answers,
    revealed: row.revealed,
    name: row.challenge_name ?? undefined,
    rival: row.rival ?? undefined,
    revision: row.revision,
  };
}

export const accountGames: GameRepository = {
  async read(id) {
    const { data, error } = await supabase
      .from("fim_2026_progress")
      .select("*")
      .eq("user_id", id)
      .eq("edition", edition)
      .maybeSingle();
    if (error) throw error;
    return data && unpack(data);
  },
  async write(id, game, revision) {
    const fields = {
      answers: game.answers,
      revealed: !!game.revealed,
      challenge_name: game.name ?? null,
      rival: game.rival ?? null,
    };
    const table = supabase.from("fim_2026_progress");
    const request = revision
      ? table
          .update(fields)
          .eq("user_id", id)
          .eq("edition", edition)
          .eq("revision", revision)
      : table.insert({ ...fields, user_id: id, edition });
    const { data, error } = await request.select("*").maybeSingle();
    if (error?.code === "23505") return null; // Another tab inserted first.
    if (error) throw error;
    return data && unpack(data);
  },
};

export function sameProgress(a: Progress, b: Progress) {
  return (
    a.answers.length === b.answers.length &&
    a.answers.every((v, i) => v === b.answers[i]) &&
    !!a.revealed === !!b.revealed &&
    a.rival === b.rival &&
    a.name === b.name
  );
}

// First saved answers are permanent. Never combine different games or replay
// stale metadata over a newer revision, even if a phone reconnects much later.
export async function syncProgress(
  id: string,
  local: Progress,
  repo = accountGames,
  edited = false
) {
  // A fresh user action can be committed in one trip. A failed comparison
  // falls through to reconciliation with the latest version on the server.
  if (edited && local.answers.length) {
    const saved = await repo.write(id, local, local.revision);
    if (saved) return { game: saved, conflict: false };
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const remote = await repo.read(id);
    if (!remote && !local.answers.length)
      return { game: local, conflict: false };
    if (remote) {
      const conflict = local.answers.some(
        (v, i) => i < remote.answers.length && v !== remote.answers[i]
      );
      if (
        conflict ||
        remote.answers.length > local.answers.length ||
        (remote.answers.length === local.answers.length &&
          (remote.revision !== local.revision || sameProgress(local, remote)))
      ) {
        return { game: remote, conflict };
      }
    }
    const saved = await repo.write(id, local, remote?.revision);
    if (saved) return { game: saved, conflict: false };
  }
  throw new Error("Concurrent annual game updates");
}
