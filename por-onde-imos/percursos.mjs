import { atlas } from "./atlas.mjs";
import { challenges, week } from "./catalogo.mjs";

export { challenges, week };
export const codes = Object.keys(atlas);
export const nameOf = code => atlas[code].name;
export const byName = (a, b) => nameOf(a).localeCompare(nameOf(b), "pt");
export const first = game => game.route ? game.route[0] : game.start;
export const last = path => path[path.length - 1];
export const goal = game => game.route ? last(game.route) : game.goal;
export const done = (game, path) => last(path) === goal(game);
export const stepCount = (game, path) => path.length - 1 - Number(done(game, path));
export const errorLimit = 4;
export const errorCount = state => state.errors + (state.previous?.errors || 0);
export const ended = (game, state) => done(game,state.path) || errorCount(state) >= errorLimit;

// A soluçom prolonga a viagem real. Os passos revelados nunca contam como acertos.
export function solution(game, state) {
  if (done(game,state.path) || errorCount(state) < errorLimit) return null;
  return [...state.path.slice(0,-1), ...shortest(game,state.path)];
}

const localDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid", day: "2-digit", month: "2-digit", year: "numeric",
});

// Um mesmo dia civil ainda que o navegador esteja noutro fuso. A distância
// entre datas UTC evita perder ou repetir desafios nas mudanças de hora.
export function calendar(instant = new Date()) {
  const parts = {};
  for (const part of localDate.formatToParts(instant)) parts[part.type] = part.value;
  const { year, month, day } = parts;
  const date = Date.UTC(+year, +month - 1, +day);
  const elapsed = (date - Date.UTC(2026, 11, 14)) / 86400000;
  const weekday = (elapsed % 7 + 7) % 7;
  const pool = week[weekday].games;
  const index = (Math.floor(elapsed / 7) % pool.length + pool.length) % pool.length;
  return { id: pool[index].id, weekday, label: day + "/" + month, key: [year, month, day].join("-") };
}

export function customGame(start, end, avoid = "") {
  if (!codes.includes(start) || !codes.includes(end) || start === end ||
      (avoid && (!codes.includes(avoid) || start === avoid || end === avoid))) return null;
  const game = {
    id: ["livre", start, end, avoid].join("-"),
    title: "De " + nameOf(start) + " até " + nameOf(end) + (avoid ? " sem passar por " + nameOf(avoid) : "") + ".",
    short: "Rota livre", start, goal: end, blocked: avoid ? [avoid] : [],
  };
  return shortest(game, [start]) ? game : null;
}

// Cada lugar, recolha ou passagem pertence a um requisito. Umha comarca
// só pode dar um crédito. Os grupos de cada desafio som disjuntos.
export function marks(game, path) {
  return (game.stops || []).map(({ label, places, links }) => {
    const i = path.findIndex((k,i) => places ? places[k] : i && links[path[i-1] + k]);
    return { label, code: path[i], detail: i < 0 ? "" : places ? places[path[i]] : links[path[i-1] + path[i]] };
  });
}

export function gained(game, next, from = "") {
  let bits = 0;
  game.stops?.forEach(({ places, links }, i) => {
    if (places?.[next] || links?.[from + next]) bits |= 1 << i;
  });
  return bits;
}

const required = game => (1 << (game.stops?.length || 0)) - 1;
const collected = (game,path) => path.reduce((bits,k,i) => bits | gained(game,k,path[i-1]),0);

export function neighbors(game, current) {
  // A ponte de Rande só pertence aos percursos que a utilizam.
  if (game.rande && current === "MOR") return [...atlas[current].near, "VIG"];
  return atlas[current].near;
}

export function restriction(game, from, next, bits) {
  if (game.blocked?.includes(next) || (game.only && !game.only.includes(next))) return "blocked";
  if (game.crossings?.some(([u,v]) => u === from && v === next || v === from && u === next)) return "crossing";
  if (game.bearing === "south" ? atlas[next].y <= atlas[from].y :
      game.bearing && atlas[next][game.bearing] >= atlas[from][game.bearing]) return "bearing";
  if (game.entry && from === game.start && next !== game.entry) return "entry";
  const add = gained(game,next,from);
  if (game.once && bits && (add || gained(game,from,next))) return "twice";
  if (game.exclusive && ((add & bits) || !add)) return "province";
  if (next === game.goal && (bits | add) !== required(game)) return "pending";
  return "";
}

const index = new Map(codes.map((k,i) => [k,i]));
const nodeId = (code,bits) => bits * codes.length + index.get(code);

// Cada nó da busca em largura guarda a comarca e as paragens cumpridas.
// O melhor percurso sem a restriçom de repetir dá um limite inferior.
// Se já for simples, é ótimo. Se repetir, exploramos as saídas possíveis
// sem permitir regressar à origem do passo. Isto conserva todas as soluçons.
export function shortest(game, path, any = false) {
  if (game.route) return game.route.slice(path.length - 1);
  const target = required(game);
  if (done(game,path)) return collected(game,path) === target ? [last(path)] : null;
  const used = new Set(path);
  const prefix = [];
  let best = null;

  function walk(start,bits) {
    const queue = [{k:start,bits,prev:null}];
    const seen = new Set();
    for (const here of queue) {
      if (here.k === game.goal) {
        const solution = [];
        for (let part=here; part; part=part.prev) solution.push(part.k);
        return solution.reverse();
      }
      for (const k of neighbors(game,here.k)) {
        if (used.has(k) || restriction(game,here.k,k,here.bits)) continue;
        const b = here.bits | gained(game,k,here.k);
        const id = nodeId(k,b);
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push({k,bits:b,prev:here});
      }
    }
    return null;
  }

  // Se um ramo se liga ao percurso por um único vértice, só poderíamos
  // sair dele repetindo a entrada. A pesquisa de articulaçons elimina
  // esses ramos de umha vez, mesmo quando contêm muitas voltas possíveis.
  function culDeSacs(root) {
    const order = new Map(), nodes = [], blocked = new Set();
    function visit(k,parent) {
      let low = nodes.length;
      order.set(k,low);
      nodes.push(k);
      let goalInside = k === game.goal;
      for (const other of neighbors(game,k)) {
        if (other === parent || (other !== root && used.has(other))) continue;
        if (order.has(other)) {
          low = Math.min(low,order.get(other));
          continue;
        }
        const begin = nodes.length;
        const branch = visit(other,k);
        if (!branch.goalInside && branch.low >= order.get(k)) {
          for (let i=begin; i<nodes.length; i++) blocked.add(nodes[i]);
        }
        low = Math.min(low,branch.low);
        goalInside ||= branch.goalInside;
      }
      return {low,goalInside};
    }
    visit(root);
    return blocked;
  }

  function search(start,bits) {
    const proposal = walk(start,bits);
    if (!proposal) return;
    const bound = proposal.length + prefix.length;
    if (best && bound >= best.length) return;
    if (!game.stops || new Set(proposal).size === proposal.length) {
      best = [...prefix,...proposal];
      return;
    }
    const dead = culDeSacs(start);
    if (dead.size) {
      let possible = bits;
      for (const k of codes) if (!used.has(k) && !dead.has(k)) possible |= gained(game,k);
      if (possible !== target && !game.once) return;
      for (const k of dead) used.add(k);
    }
    const next = [proposal[1],...neighbors(game,start).filter(k=>k!==proposal[1])];
    prefix.push(start);
    for (const k of next) {
      if (used.has(k) || restriction(game,start,k,bits)) continue;
      used.add(k);
      search(k,bits | gained(game,k,start));
      used.delete(k);
      if (best && (any || best.length <= bound)) break;
    }
    prefix.pop();
    for (const k of dead) used.delete(k);
  }
  search(last(path),collected(game,path));
  return best;
}

export function check(game, path, next) {
  const here = last(path);
  if (done(game,path) || here === next || !codes.includes(next)) return "stay";
  if (game.blocked?.includes(next)) return "blocked";
  if (!neighbors(game, here).includes(next)) return "far";
  if (game.route) return next === game.route[path.length] ? "ok" : "off";
  if (path.includes(next)) return "repeat";
  const why = restriction(game,here,next,collected(game,path));
  if (why) return why;
  const rest = shortest(game,[...path,next],!game.quick);
  if (!rest) return "trap";
  if (game.quick && rest.length + path.length > shortest(game,[first(game)]).length) return "detour";
  return "ok";
}

export function fresh(game, easy = false) {
  return finishIfConnected(game, { usedMap: easy, path: [first(game)], misses: [], tried: [], errors: 0 });
}

function advance(state, code) {
  state.path.push(code);
  state.misses = state.misses.filter(k => !state.path.includes(k));
  state.tried = [];
}

export function finishIfConnected(game, state) {
  const end = goal(game);
  if (check(game, state.path, end) === "ok") advance(state, end);
  return state;
}

export function attempt(game, state, code) {
  if (ended(game,state)) return "stay";
  const result = check(game, state.path, code);
  if (result === "stay") return result;
  if (result === "ok") {
    advance(state, code);
    finishIfConnected(game, state);
  } else if (!state.tried.includes(code)) {
    state.tried.push(code);
    if (!state.misses.includes(code)) state.misses.push(code);
    state.errors++;
  }
  return result;
}

export function shareText(game, day, url, result) {
  if (!result) return "";
  const heading = day.id === game.id ? "📅 Desafio do dia · "+day.label : "📍 Viagem";
  return [
    "🎒 Desafio · LoGaliZa",
    heading+" · "+game.short,
    "",
    game.shareTitle || game.title,
    "",
    (result.lost ? "🛑 " : "🏁 ")+result.victory+(result.easy ? " · Modo fácil" : ""),
    result.score,
    "",
    url,
  ].join("\n");
}
