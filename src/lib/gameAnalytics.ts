import { track } from "@vercel/analytics";
import { dailyEntry } from "../fim-2026/rematch";
import { MAX_TRY_COUNT } from "../domain/scoring";

export const consentKey = "logaliza:analytics:v1:consent";
const entryKey = "logaliza:analytics:v1:entry";
const arrivalKey = "logaliza:analytics:v1:fim-2026";
const signupKey = "logaliza:analytics:v1:registration";
const roundsKey = "logaliza:analytics:v1:rounds";
export type Consent = "granted" | "denied";
type Mode = "daily" | "audio_pilot";

const sources = ["facebook", "instagram", "x", "bluesky", "google", "other", "direct_or_unknown", "internal_test"] as const;
type Source = typeof sources[number];
const media = ["paid_social", "social", "referral", "unknown", "test"] as const;
interface Entry {
  source: Source;
  medium: typeof media[number];
  campaign: "proba_2e" | "fim_2026" | "desforra" | "other" | "unmarked";
}
interface Round {
  key: string;
  entry: Entry;
  complete: boolean;
}

export function browserOptsOut(): boolean {
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true ||
    navigator.doNotTrack === "1";
}

export function readConsent(): Consent | null {
  if (browserOptsOut()) return "denied";
  try {
    const choice = localStorage.getItem(consentKey);
    return choice === "granted" || choice === "denied" ? choice : null;
  } catch {
    return "denied";
  }
}

export function saveConsent(choice: Consent): void {
  try {
    localStorage.setItem(consentKey, choice);
  } catch { /* Optional measurement never blocks play. */ }
  if (choice === "denied") forgetAnalyticsHistory();
}

export function forgetAnalyticsHistory(): void {
  try {
    localStorage.removeItem(arrivalKey);
    localStorage.removeItem(roundsKey);
    sessionStorage.removeItem(entryKey);
    localStorage.removeItem(signupKey);
  } catch { /* Storage may be disabled. */ }
}

function network(host: string): Source {
  if (/(^|\.)facebook\.com$/.test(host) || host === "com.facebook.katana") return "facebook";
  if (/(^|\.)instagram\.com$/.test(host) || host === "com.instagram.android") return "instagram";
  if (/(^|\.)(x\.com|twitter\.com)$/.test(host) || host === "t.co" || host === "com.twitter.android") return "x";
  if (/(^|\.)bsky\.app$/.test(host)) return "bluesky";
  if (/^(www\.)?google\.(com|es|pt|gal)$/.test(host)) return "google";
  return host ? "other" : "direct_or_unknown";
}

export function classifyEntry(url: URL, referrer: string): Entry {
  const tag = url.searchParams.get("utm_source")?.toLowerCase();
  const medium = url.searchParams.get("utm_medium")?.toLowerCase();
  const campaign = url.searchParams.get("utm_campaign");
  if (tag === "logaliza_qa" && medium === "test") return { source: "internal_test", medium: "test", campaign: "unmarked" };
  const from = dailyEntry(url.search);
  if (from) return { source: "other", medium: "referral", campaign: from.kind === "special" ? "fim_2026" : "desforra" };
  let host = "";
  try { if (referrer) host = new URL(referrer).hostname; } catch { /* Missing referrer. */ }
  let source = network(host === url.hostname ? "" : host);
  if (tag === "fb" || tag === "facebook") source = "facebook";
  else if (tag === "ig" || tag === "instagram") source = "instagram";
  else if (tag === "twitter" || tag === "x") source = "x";
  else if (tag === "bluesky" || tag === "bsky") source = "bluesky";
  else if (tag) source = "other";
  // X appends this parameter to ad clicks. Keep only its presence, never the click ID.
  const xAdClick = Boolean(url.searchParams.get("twclid")) && (!tag || source === "x");
  if (xAdClick) source = "x";
  const social = ["facebook", "instagram", "x", "bluesky"].includes(source);
  const paid = xAdClick || (social && (medium === "paid_social" || medium === "cpc" || medium === "paid"));
  return {
    source,
    medium: paid ? "paid_social" : social ? "social" : source === "direct_or_unknown" ? "unknown" : "referral",
    campaign: campaign === "proba_2e" ? campaign : campaign ? "other" : "unmarked",
  };
}

function validEntry(entry: Entry | null): entry is Entry {
  return !!entry && sources.includes(entry.source) && media.includes(entry.medium) &&
    ["proba_2e", "fim_2026", "desforra", "other", "unmarked"].includes(entry.campaign);
}

function readStored<T>(storage: Storage, key: string, fallback: T): T {
  try { return JSON.parse(storage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

export function isMeasurementDisabled() {
  const params = new URLSearchParams(location.search);
  return import.meta.env.VITE_FIM_2026_STAGING === "1" ||
    import.meta.env.VITE_FIM_2026_REVIEW === "1" ||
    (params.get("utm_source") === "logaliza_qa" && params.get("utm_medium") === "test");
}

export function canMeasure() {
  return !isMeasurementDisabled() && readConsent() === "granted";
}

type MetricFields = Record<string, string | boolean | number>;

// The standard Vercel event accepts two properties. Keep the existing GA4
// stream useful for detailed breakdowns and teams without custom events.
function emit(name: string, fields: MetricFields, compact = fields) {
  if (!canMeasure()) return;
  try { track(name, compact); } catch { /* Optional provider. */ }
  try {
    window.gtag?.("event", name, {
      ...fields,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : "",
    });
  } catch { /* Optional provider. */ }
}

export function rememberEntry(): void {
  if (!canMeasure()) return;
  try {
    const entry = classifyEntry(new URL(location.href), document.referrer);
    if (location.pathname.startsWith("/fim-2026")) return;
    const navigation = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
    const sameSite = document.referrer && new URL(document.referrer).origin === location.origin;
    if (entry.source === "direct_or_unknown" && (sameSite || navigation?.type === "reload") && sessionStorage.getItem(entryKey)) return;
    sessionStorage.setItem(entryKey, JSON.stringify(entry));
    if ((entry.campaign === "fim_2026" || entry.campaign === "desforra") && !localStorage.getItem(arrivalKey)) {
      localStorage.setItem(arrivalKey, entry.campaign);
      emit("daily_arrival", { campaign: entry.campaign });
    }
  } catch { /* A valid guess can still classify its own landing URL. */ }
}

export async function recordGameGuess(mode: Mode, puzzle: string, attempt: number, won: boolean): Promise<void> {
  if (!canMeasure() || attempt < 1 || attempt > MAX_TRY_COUNT) return;

  const record = () => {
    if (!canMeasure()) return;
    const stored: unknown = readStored(localStorage, roundsKey, []);
    const rounds: Round[] = Array.isArray(stored) ? stored.filter(r => r && validEntry(r.entry)) : [];
    const key = mode + ":" + puzzle;
    let round = rounds.find(r => r.key === key);
    const started = !round && attempt === 1;
    if (!round) {
      // An ongoing or restored game without a measured start is outside this cohort.
      if (!started) return;
      const entry = readStored<Entry | null>(sessionStorage, entryKey, null);
      round = { key, entry: validEntry(entry) ? entry : classifyEntry(new URL(location.href), document.referrer), complete: false };
      rounds.push(round);
    }
    if (round.complete) return;
    const finished = won || attempt === MAX_TRY_COUNT;
    if (!started && !finished) return;
    round.complete = finished;
    localStorage.setItem(roundsKey, JSON.stringify(rounds.slice(-32)));
    const properties = { mode, source: round.entry.source, medium: round.entry.medium, campaign: round.entry.campaign };
    if (started) {
      emit("game_start", properties, { mode, campaign: properties.campaign });
      if (mode === "daily") {
        // Puzzle keys use Galicia calendar dates. Only send the interval, never
        // a nickname, date, challenge, answers, identifier or browsing history.
        const first = rounds.find(r => r.key.startsWith("daily:") &&
          (r.entry.campaign === "fim_2026" || r.entry.campaign === "desforra"));
        if (first) {
          const interval = (Date.parse(puzzle) - Date.parse(first.key.slice(6))) / 86400000;
          if (interval === 1 || interval === 7) {
            emit("daily_return", { campaign: first.entry.campaign, days: interval });
          }
        }
      }
    }
    if (finished) {
      const result = won ? "won" : "lost";
      emit("game_complete", { ...properties, attempts: attempt, result },
        { campaign: properties.campaign, result });
    }
  };
  try {
    if (navigator.locks) await navigator.locks.request(roundsKey, record);
    else record();
  } catch { /* Blocked analytics/storage must never interrupt a guess. */ }
}

export type AnnualEvent =
  | { type: "fim_invite_view" | "fim_invite_click"; placement: "start" | "end"; state: "new" | "resume" | "completed" }
  | { type: "fim_challenge_open" | "fim_challenge_accept"; completed: boolean }
  | { type: "fim_start"; duel: boolean }
  | { type: "fim_pause"; question: number }
  | { type: "fim_complete"; score: number; duel: boolean }
  | { type: "fim_share" | "rematch_share"; method: "native" | "copy" }
  | { type: "fim_daily_click"; placement: "header" | "result" }
  | { type: "fim_galeguia_click"; placement: "credit_intro" | "credit_result" | "challenge" }
  | { type: "fim_login_open" };

export function recordAnnualEvent(event: AnnualEvent) {
  if (!canMeasure()) return;
  const { type, ...fields } = event;
  emit(type, fields);
}

export function recordBonus(puzzle: string, bonus: "shield" | "map" | "municipalities", correct: boolean) {
  if (!canMeasure()) return;
  try {
    const rounds = readStored<(Round & { bonuses?: string[] })[]>(localStorage, roundsKey, []);
    const round = rounds.find(r => r.key === "daily:" + puzzle);
    if (!round?.complete || !validEntry(round.entry) || round.bonuses?.includes(bonus)) return;
    round.bonuses = [...(round.bonuses ?? []), bonus];
    localStorage.setItem(roundsKey, JSON.stringify(rounds));
    emit("bonus_attempt", { bonus, correct, campaign: round.entry.campaign }, { bonus, correct });
  } catch { /* Optional measurement. */ }
}

// Only count a registration if the account was created during this flow and
// Supabase subsequently confirms a session. Store no address, ID or OAuth data.
export function registrationIntent(method: "email" | "google") {
  if (!canMeasure()) return;
  const campaign = location.pathname.startsWith("/fim-2026") ? "fim_2026" :
    classifyEntry(new URL(location.href), "").campaign;
  if (campaign !== "fim_2026" && campaign !== "desforra") return;
  try {
    localStorage.setItem(signupKey, JSON.stringify({ campaign, method, time: Date.now() }));
    emit("registration_request", { campaign, method });
  } catch { /* Optional measurement. */ }
}

export function registrationConfirmed(created: string) {
  if (!canMeasure()) return;
  try {
    const pending = readStored<{campaign: string; method: string; time: number} | null>(localStorage, signupKey, null);
    if (!pending) return;
    localStorage.removeItem(signupKey);
    if (!["fim_2026", "desforra"].includes(pending.campaign) ||
        !["email", "google"].includes(pending.method) || !Number.isFinite(pending.time) ||
        Date.now() - pending.time > 86400000 || pending.time > Date.now() ||
        !(Date.parse(created) >= pending.time - 60000)) return;
    emit("registration_confirmed", { campaign: pending.campaign, method: pending.method });
  } catch { /* Optional measurement. */ }
}
