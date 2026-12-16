import { questions } from "./questions";
import { total, validPicks } from "./storage";

export type Rival = { name: string; answers: number[] };

export function score(picks: number[], count = picks.length) {
  return picks
    .slice(0, count)
    .reduce((sum, pick, i) => sum + Number(pick === questions[i].correct), 0);
}

export const nameLimit = 22;
export function nickname(raw: string) {
  // Do not allow control characters or bidirectional text overrides in the scoreboard.
  return raw
    .normalize("NFC")
    .replace(
      /[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,
      ""
    )
    .replace(/\s+/g, " ")
    .slice(0, nameLimit)
    .trim();
}

// Version 1: a UTF-8 nickname and 40 choices packed into 10 bytes.
// The link contains no account ID or claimed score. It is for friendly games,
// not a signed competition result. The check byte detects cut or damaged links.
function checksum(bytes: number[]) {
  return bytes.reduce((n, byte) => (n * 31 + byte) & 255, 0);
}

export function encodeDuel(name: string, picks: number[]) {
  if (!validPicks(picks) || picks.length !== total)
    throw new Error("Partida incompleta");
  const bytes = [
    1,
    ...Array.from(new TextEncoder().encode(nickname(name) || "Rival")),
  ];
  for (let i = 0; i < total; i += 4) {
    bytes.push(
      (picks[i] << 6) | (picks[i + 1] << 4) | (picks[i + 2] << 2) | picks[i + 3]
    );
  }
  bytes.push(checksum(bytes));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function decodeDuel(token?: string): Rival | null {
  if (!token || !/^[\w-]{18,104}$/.test(token)) return null;
  try {
    const bytes = Array.from(
      atob(token.replace(/-/g, "+").replace(/_/g, "/")),
      (c) => c.charCodeAt(0)
    );
    const check = bytes.pop();
    if (bytes[0] !== 1 || checksum(bytes) !== check) return null;
    const packed = bytes.splice(-total / 4);
    const name = new TextDecoder("utf-8", { fatal: true }).decode(
      new Uint8Array(bytes.slice(1))
    );
    const answers = packed.flatMap((byte) => [
      byte >> 6,
      (byte >> 4) & 3,
      (byte >> 2) & 3,
      byte & 3,
    ]);
    return encodeDuel(name, answers) === token ? { name, answers } : null;
  } catch {
    return null;
  }
}
