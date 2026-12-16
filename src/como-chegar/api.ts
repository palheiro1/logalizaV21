import type { Board } from "../components/ChampionshipAccount";
import { supabase } from "../lib/supabase";

// This build can be served before the RPCs are installed, or while paused.
export const trainingOnly = import.meta.env.VITE_COMO_CHEGAR_TREINO === "1";

export interface Challenge {
  day: string;
  a: string;
  b: string;
  c: string;
  preseason: boolean;
}

// The server derives the actual account from the session and compares it
// with expected_user, even when the SDK refreshes a token during a request.
export async function play(
  user: string,
  day: string,
  detour: boolean,
  command: "read" | "hint" | "pick" | "easy",
  region: string | null,
  version: number
) {
  const { data, error } = await supabase
    .rpc("play_route", {
      expected_user: user,
      target_day: day,
      mode: detour ? "detour" : "classic",
      command,
      region,
      expected_version: version,
      request_id: crypto.randomUUID(),
    })
    .abortSignal(AbortSignal.timeout(9000));
  if (error || !data) throw error ?? new Error("Missing game");
  return data;
}

export async function challenge(): Promise<Challenge | null> {
  if (trainingOnly) return null;
  const { data, error } = await supabase
    .rpc("get_route_day")
    .abortSignal(AbortSignal.timeout(5500));
  if (error || !data) throw error ?? new Error("Missing challenge");
  return data as unknown as Challenge;
}

export async function leaderboard(previous = false): Promise<Board> {
  const { data, error } = await supabase
    .rpc("get_route_monthly_leaderboard", {
      previous_month: previous,
    })
    .abortSignal(AbortSignal.timeout(9000));
  if (error || !data) throw error ?? new Error("Missing board");
  return data as unknown as Board;
}
