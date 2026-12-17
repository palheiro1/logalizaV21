import {
  type AnnualEvent,
  isMeasurementDisabled,
  readConsent,
  recordAnnualEvent,
} from "../lib/gameAnalytics";
import { supabaseAnonKey, supabaseUrl } from "../lib/supabase";

// Only called from a fresh answer in Quiz. Restoring, importing or reviewing
// a game never emits a milestone. No new browser storage or tracking ID.
export function recordQuizEvent(event: AnnualEvent) {
  if (
    (event.type === "fim_start" || event.type === "fim_complete") &&
    !isMeasurementDisabled() &&
    readConsent() !== "denied" &&
    ["https://logaliza.vercel.app", "https://logaliza-v21.vercel.app"].includes(
      location.origin
    )
  ) {
    void count(event.type === "fim_start" ? "start" : "complete");
  }
  // The detailed analytics providers still require explicit opt-in.
  recordAnnualEvent(event);
}

async function count(milestone: "start" | "complete") {
  try {
    // The signed-in Supabase client would attach the player's access token.
    await fetch(supabaseUrl + "/functions/v1/fim-2026-count", {
      method: "POST",
      headers: {
        apikey: supabaseAnonKey,
        Authorization: "Bearer " + supabaseAnonKey,
      },
      body: milestone,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      keepalive: true,
    });
  } catch {
    // A lost acknowledgement must not cause another increment or block play.
  }
}
