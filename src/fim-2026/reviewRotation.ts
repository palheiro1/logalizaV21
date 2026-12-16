import seedrandom from "seedrandom";
import { countriesWithImage } from "../environment";

// Photo-only rotation for the year-end guest build. Only public comarca codes
// and photo numbers are used. The tests compare each day with the live game.
const extraPhotos = (
  "BAM MOR TCH TME MAR VDO VIA TNA ARC ARN BAL BAR BER BUR CAL CAR CEL CHA COM " +
  "COR COS COU DEC EUM LIM LUG MAS MON MUR ORD ORT OUR PAR PON RIB SAL SAR " +
  "TAV TCA TLE TMO TTR TRA ULH VIG ANC SEA CND BEZ"
).split(" ");

function shuffled<T>(items: T[], seed: string) {
  const values = items.slice();
  const next = seedrandom.alea(seed);
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

const photos = countriesWithImage.flatMap((country) =>
  [2, 3, 4, 5, 6].map((imageNumber) => ({ country, imageNumber }))
);

export function reviewPhoto(day: string) {
  const offset = (Date.parse(day) - Date.parse("2026-09-18")) / 86400000;
  const slot = Math.floor(offset / 6);
  if (offset % 6 === 0) {
    const size = extraPhotos.length + 1;
    const cycle = Math.floor(slot / size);
    const order = shuffled(
      extraPhotos,
      "logaliza-v21-audio-cadence-cycle-" + cycle
    );
    order.splice(7, 0, "VDI");
    const code = order[((slot % size) + size) % size];
    return {
      country: countriesWithImage.find((c) => c.code === code)!,
      imageNumber: 2,
    };
  }
  const index = offset - slot - 1;
  const cycle = Math.floor(index / photos.length);
  const order = shuffled(photos, "logaliza-v21-cadenced-images-cycle-" + cycle);
  return order[((index % order.length) + order.length) % order.length];
}
