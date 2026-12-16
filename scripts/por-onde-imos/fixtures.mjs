// Feed the real player's state transitions to a disposable database only.
import {
  attempt,
  calendar,
  check,
  codes,
  done,
  first,
  fresh,
  shortest,
  week,
} from "../../por-onde-imos/percursos.mjs";
const cases = [];
for (const [weekday, pool] of week.entries()) {
  for (const [i, g] of pool.games.entries()) {
    const day = calendar(
      new Date(Date.UTC(2026, 11, 14 + weekday + 7 * i, 12))
    );
    if (day.id !== g.id) throw Error(day.id);
    for (const errors of [false, true]) {
      const moves = [];
      let state = fresh(g);
      for (const leg of [g, g.after].filter(Boolean)) {
        const path = shortest(leg, [first(leg)]);
        function play(code) {
          const outcome = check(leg, state.path, code);
          const suffix =
            outcome === "ok"
              ? shortest(leg, [...state.path, code], !leg.quick).slice(1)
              : [];
          attempt(leg, state, code);
          if (leg.after && done(leg, state.path))
            state = { ...fresh(leg.after), previous: state };
          moves.push({ code, suffix, state: structuredClone(state) });
        }
        if (errors) {
          const bad = codes.find(
            (k) => !["ok", "stay"].includes(check(leg, state.path, k))
          );
          play(bad);
          play(bad);
        }
        for (const k of path.slice(1, -1)) play(k);
      }
      cases.push({
        day: day.key,
        id: g.id,
        errors,
        moves,
        points: errors ? (g.after ? 50 : 75) : 120,
      });
    }
  }
}
process.stdout.write(
  "insert into samples values ('" +
    JSON.stringify(cases).replaceAll("'", "''") +
    "'::jsonb);\n"
);
