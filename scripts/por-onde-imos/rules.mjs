// Compile the same 51-comarca transitions used in the map. A stop mask records
// the visits already made. No answer or score is accepted from a player.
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
// Compare with all migrations applied in the disposable database. Reading
// the original seed alone would miss later additions to the weekly calendar.
if (process.argv.includes("--verify")) {
  process.stdout.write(`
create temp table expected_rules (like rotas_private.rules including constraints);
${seed.replace("insert into rotas_private.rules", "insert into expected_rules")}
do $$
begin
  if exists (
    select 1 from expected_rules e full join rotas_private.rules r using (slug)
    where (e.weekday,e.slot,e.rule) is distinct from (r.weekday,r.slot,r.rule)
  ) then raise exception 'The published rules and local catalogue differ'; end if;
end $$;
`);
} else if (process.argv.includes("--sql")) {
  process.stdout.write(seed + "\n");
} else {
  console.log(games.length, "desafios,", codes.length, "comarcas,", seed.length, "bytes");
}
