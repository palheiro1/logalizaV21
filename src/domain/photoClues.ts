// The same key identifies a slot in the daily rotation and its static article.
// Only paths belong in the game bundle. The text and credits are read at build time.
export const AVAILABLE_IMAGE_NUMBERS = [2, 3, 4, 5, 6];

const replacements = new Set([
  "ARC2",
  "ARC3",
  "BUR2",
  "CAB6",
  "CAR6",
  "CHA4",
  "CND5",
  "COS6",
  "COU6",
  "LUG5",
  "OUR6",
  "PON6",
  "RIB6",
  "SEA2",
  "TLE6",
  "TME6",
  "TNA4",
  "VDO6",
  "VIA6",
  "VIG6",
]);

export function articlePath(code: string, number: number) {
  return `/saber-mais/${code.toLowerCase()}${number}.html`;
}

export function photoPath(
  code: string,
  stem: string,
  number: number,
  use: "photo" | "audio" | "archive" = "photo"
) {
  // The annual archive and the fallback in the audio player keep their originals.
  const variant = use === "photo" && replacements.has(code + number) ? "b" : "";
  return `${code.toLowerCase()}/${stem}${number}${variant}.jpg`;
}
