// Compile the same 51-comarca transitions used in the map. A stop mask records
// the visits already made. No answer or score is accepted from a player.
import { readFile } from "node:fs/promises";
import {
  codes,
  first,
  gained,
  goal,
  neighbors,
  restriction,
  shortest,
  week,
} from "../../por-onde-imos/percursos.mjs";

function compile(g) {
  const rule = {
    start: first(g),
    goal: goal(g),
    min: shortest(g, [first(g)]).length - 2,
  };
  if (g.after) rule.after = compile(g.after);
  if (g.route) return { ...rule, route: g.route };
  const graph = {};
  const queue = new Set([first(g) + gained(g, first(g))]);
  for (const tag of queue) {
    const from = tag.slice(0, 3),
      mask = Number(tag.slice(3));
    if (from === goal(g)) continue;
    const outgoing = {};
    for (const to of neighbors(g, from)) {
      if (restriction(g, from, to, mask)) continue;
      const next = to + (mask | gained(g, to, from));
      queue.add(next);
      outgoing[to] = next;
    }
    graph[tag] = outgoing;
  }
  return { ...rule, initial: [...queue][0], quick: !!g.quick, graph };
}
const games = week.flatMap(({ games }, d) =>
  games.map(
    (g, i) => `(${d},${i},'${g.id}','${JSON.stringify(compile(g))}'::jsonb)`
  )
);
const seed = `-- BEGIN GENERATED RULES
insert into rotas_private.rules(weekday,slot,slug,rule) values
${games.join(",\n")};
-- END GENERATED RULES`;
const file = new URL(
  "../../supabase/migrations/20261215091151_por_onde_imos_monthly_championship.sql",
  import.meta.url
);
const sql = await readFile(file, "utf8");
const out = sql.replace(
  /-- BEGIN GENERATED RULES[^]*?-- END GENERATED RULES/,
  () => seed
);
if (!out.includes(seed)) throw Error("Missing SQL seed marker");
if (process.argv.includes("--sql")) {
  process.stdout.write(seed + "\n");
  process.exit(0);
}
if (out !== sql)
  throw Error("Publish a new migration for the changed calendar or rules");
console.log(
  games.length,
  "desafios,",
  codes.length,
  "comarcas,",
  seed.length,
  "bytes"
);
