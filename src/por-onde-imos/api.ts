import { supabase } from "../lib/supabase";
import type { Board } from "../components/ChampionshipAccount";

export async function today() {
  const { data, error } = await supabase
    .rpc("get_imos_day")
    .abortSignal(AbortSignal.timeout(6000));
  if (error || !data) throw error ?? new Error("Missing challenge");
  return data as unknown as { day: string; id: string; preseason: boolean };
}

export async function play(
  user: string,
  day: string,
  id: string,
  command: "read" | "pick" | "easy",
  version: number,
  region: string | null,
  suffix: string[]
) {
  const { data, error } = await supabase
    .rpc("play_imos", {
      expected_user: user,
      target_day: day,
      challenge: id,
      command,
      region,
      expected_version: version,
      request_id: crypto.randomUUID(),
      suffix,
    })
    .abortSignal(AbortSignal.timeout(9000));
  if (error || !data) throw error ?? new Error("Missing run");
  return data;
}

export async function leaderboard(previous = false): Promise<Board> {
  const { data, error } = await supabase
    .rpc("get_imos_monthly_leaderboard", {
      previous_month: previous,
    })
    .abortSignal(AbortSignal.timeout(9000));
  if (error || !data) throw error ?? new Error("Missing board");
  return data as unknown as Board;
}
