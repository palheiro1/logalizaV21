import atlas from "./atlas.json";

// Walk only the revealed comarcas. The first path to the flag is the shortest
// one on this board, which can be longer than the optimum on the full map.
// The atlas uses the same neighbour order as route_private.regions.
export function connect({ a, b, c }, picks, here, choice) {
  const paths = new Map([[a, [a]]]);
  const queue = [a];
  for (const from of queue) {
    for (const k of atlas[from].near) {
      if (k === c || paths.has(k)) continue;
      // On a custom trip between neighbours, let the player choose the flag.
      if (!picks.has(k) && (k !== b || from === a)) continue;
      paths.set(k, [...paths.get(from), k]);
      if (k !== b) queue.push(k);
    }
  }
  const arrival = paths.get(b);
  const path = arrival ?? paths.get(choice) ?? paths.get(here) ?? [a];
  const linked = new Map();
  const missed = [];
  for (const k of picks.keys()) {
    const ok = arrival ? path.includes(k) : paths.has(k);
    linked.set(k, ok);
    // A premature attempt at the flag counts once. An island that eventually
    // joins the route is a valid step, regardless of selection order.
    if (k !== c && (!ok || (k === b && choice !== b))) missed.push(k);
  }
  if (arrival) linked.set(b, true);
  return { path, picks: linked, missed, errors: missed.length };
}

// A branch can end in a cul-de-sac. Let the next crossing start anywhere
// along the connected part of the player's map.
export function frontier({ a, c }, picks) {
  const moves = new Set();
  for (const k of [a, ...picks.keys()]) {
    if (k !== a && !picks.get(k)) continue;
    for (const n of atlas[k].near) {
      if (n !== a && n !== c && !picks.has(n)) moves.add(n);
    }
  }
  return [...moves];
}
