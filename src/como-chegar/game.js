import { challenge, leaderboard, play } from "./api";
import { connect, frontier } from "./connections";
import { APP_URL } from "../config/app";
// Mapa simplificado a partir de public/maps/mapa-das-comarcas.pdf e da toponímia da Logaliza.
import atlas from "./atlas.json";
const land = Object.fromEntries(
  Object.entries(atlas).map(([code, entry]) => [code, { ...entry }])
);
// Domingo a sábado. Partida, meta e comarca fechada no Desvio.
const games = [
  ["LUG", "PON", "CAR"],
  ["COR", "VIG", "COM"],
  ["OUR", "TRA", "LUG"],
  ["COS", "TLE", "DEC"],
  ["COM", "VDO", "COU"],
  ["LUG", "BAM", "TMO"],
  ["VIG", "MAR", "TMO"],
];
const $ = (id) => document.getElementById(id);
const ui = (s) =>
  '<svg class="ui" aria-hidden="true"><use href="#i-' + s + '"/></svg>';
const nameOf = (k) => land[k].name,
  byName = (a, b) => nameOf(a).localeCompare(nameOf(b), "pt");
function calendar(now) {
  let year = now.getFullYear(),
    month = now.getMonth() + 1,
    day = now.getDate();
  try {
    const format = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Madrid",
      calendar: "gregory",
      numberingSystem: "latn",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const parts = {};
    for (const item of format.formatToParts(now))
      parts[item.type] = Number(item.value);
    if (
      parts.year >= 1970 &&
      parts.month >= 1 &&
      parts.month <= 12 &&
      parts.day >= 1 &&
      parts.day <= 31
    ) {
      year = parts.year;
      month = parts.month;
      day = parts.day;
    }
  } catch (e) {
    /* Use the device calendar if timezone data is unavailable. */
  }
  const serial = Date.UTC(year, month - 1, day);
  const two = (n) => ("0" + n).slice(-2);
  return {
    index: new Date(serial).getUTCDay(),
    label: two(day) + "/" + two(month),
    serial,
  };
}
const codes = Object.keys(land).sort(byName);
for (const k of codes) land[k].d = $("shape-" + k).getAttribute("d");

const known = (k) => Object.prototype.hasOwnProperty.call(land, k);
const last = (arr) => arr[arr.length - 1];
const amount = (n, one, many) => n + " " + (n === 1 ? one : many);
const steps = (n) => amount(n, "passo", "passos");
const namePath = (path) => path.map(nameOf).join(" → ");
const articles = {
  a: "COR COS MAR TCH TNA ULH TMO TME TLE TCA TTR BAL LIM PAR CAB",
  o: "BAM CAR CND COU EUM ORT RIB SAL VDI BEZ MOR DEC",
  os: "ANC",
  as: "MAS",
};
function article(code) {
  for (const key of Object.keys(articles))
    if (articles[key].split(" ").includes(code)) return key;
  return "";
}
function direction(code, from) {
  const art = article(code);
  const prep = from
    ? art
      ? "d" + art
      : "de"
    : { a: "à", o: "ao", os: "aos", as: "às" }[art] || "a";
  return prep + " " + nameOf(code);
}
const keyOf = (a, b, c) => [a, b, c].filter(Boolean).join("-").toLowerCase();
const urlFor = (a, b, c) =>
  APP_URL +
  "/como-chegar/?rota=" +
  keyOf(a, b, c) +
  (followingDay && day ? "&dia=" + day.day : "");
const sessions = new Map(),
  alternate = new Map();
let today = calendar(new Date()),
  route,
  state,
  dist,
  limit,
  available = [],
  easy = false,
  followingDay = false;
function distances(destination, closed) {
  const result = new Map([[destination, 0]]),
    queue = [destination];
  for (const x of queue)
    for (const y of land[x].near) {
      if (y !== closed && !result.has(y)) {
        result.set(y, result.get(x) + 1);
        queue.push(y);
      }
    }
  return result;
}
function makeTrip(a, b, c = null) {
  if (
    !known(a) ||
    !known(b) ||
    a === b ||
    (c && (!known(c) || a === c || b === c))
  )
    return null;
  const n = distances(b, c).get(a);
  return Number.isInteger(n) ? { a, b, c, n, key: keyOf(a, b, c) } : null;
}
let day = null,
  player,
  ranked = false,
  busy = false,
  generation = 0,
  connectionLost = false;
const cacheKey = () =>
  [player || "guest", day?.day || today.serial, route.key].join("/");
const isOfficialTrip = (t) =>
  day && t.a === day.a && t.b === day.b && (!t.c || t.c === day.c);

function todayTrip() {
  const [a, b] = day ? [day.a, day.b] : games[today.index];
  return makeTrip(a, b);
}
function startLocation() {
  const params = new URLSearchParams(location.search);
  const parts = (params.get("rota") || "").toUpperCase();
  const desired = /^[A-Z]{3}-[A-Z]{3}(-[A-Z]{3})?$/.test(parts)
    ? makeTrip(...parts.split("-"))
    : null;
  // A shared official challenge can resume only its original day. Legacy
  // links, expired challenges and custom trips are independent practice.
  const current =
    !desired ||
    Boolean(isOfficialTrip(desired) && params.get("dia") === day.day);
  openTrip(desired || todayTrip(), current, false);
}
function fresh() {
  return {
    path: [route.a],
    picks: new Map(),
    lastPick: null,
    missed: [],
    hint: null,
    errors: 0,
    clues: 0,
    usedEasy: false,
    version: 0,
  };
}
function syncStatus() {
  const active = busy || connectionLost;
  $("game").setAttribute("aria-busy", String(busy));
  for (const id of [
    "move",
    "hint",
    "easy",
    "restart",
    "advance",
    "normal",
    "avoid",
    "share",
  ]) {
    $(id).inert = active;
  }
  $("syncAlert").hidden = !connectionLost;
  $("standingMode").textContent = busy
    ? "A sincronizar…"
    : connectionLost
    ? "Por sincronizar"
    : ranked
    ? day.preseason
      ? "Pré-temporada"
      : "Em competiçom"
    : !day
    ? "Treino local"
    : followingDay && !player
    ? "Treino · Sem conta"
    : "Treino";
  $("standingMode").classList.toggle("ranked", ranked);
}
function syncFailure() {
  busy = false;
  connectionLost = true;
  $("syncAlert").querySelector("span").textContent =
    "Perdeu-se a ligaçom. Verifica a partida guardada antes de continuar.";
  syncStatus();
}
function resetDialogs() {
  $("forfeit").returnValue = "cancel";
  for (const id of ["sharing", "forfeit", "editor", "picker"])
    if ($(id).open) $(id).close();
  $("copy").value = "";
  $("options").replaceChildren();
  $("myPoints").textContent = "";
}
export function setPlayer(user) {
  if (player === user) return;
  player = user;
  generation++;
  resetDialogs();
  sessions.clear();
  alternate.clear();
  easy = false;
  ranked = false;
  connectionLost = false;
  state = fresh();
  render();
  if (player === undefined) {
    busy = true;
    syncStatus();
    return;
  }
  refreshDay();
}
async function refreshDay(midnight = false) {
  const ticket = ++generation;
  busy = true;
  connectionLost = false;
  syncStatus();
  try {
    const freshDay = await challenge();
    if (ticket !== generation) return;
    if (freshDay && !makeTrip(freshDay.a, freshDay.b, freshDay.c))
      throw Error("Invalid trip");
    day = freshDay;
  } catch {
    if (ticket !== generation) return;
    if (day && player) {
      syncFailure();
      return;
    }
    day = null;
  }
  if (midnight && followingDay) openTrip(todayTrip(), true, true);
  else startLocation();
}
function openTrip(next, follow = false, update = true) {
  if (!next) return;
  ++generation;
  if ($("map").classList.contains("large")) zoom(false);
  followingDay = follow;
  route = next;
  easy = false;
  connectionLost = false;
  ranked = Boolean(player && follow && isOfficialTrip(next));
  if (next.c && !follow) alternate.set(keyOf(next.a, next.b), next.c);
  dist = distances(route.b, route.c);
  limit = route.n;
  if (update) {
    try {
      const u = new URL(location.href);
      u.search =
        follow && !route.c
          ? ""
          : "?rota=" + route.key + (follow && day ? "&dia=" + day.day : "");
      u.hash = "";
      if (location.href !== u.href) history.pushState(null, "", u.href);
    } catch {
      /* Local preview without access to browser history */
    }
  }
  if (!ranked && !sessions.has(cacheKey())) sessions.set(cacheKey(), fresh());
  state = ranked ? fresh() : sessions.get(cacheKey());
  busy = false;
  render();
  if (ranked) sendMove("read");
}
function updateDay() {
  const next = calendar(new Date());
  if (next.serial === today.serial) return;
  today = next;
  sessions.clear();
  resetDialogs();
  refreshDay(true);
}
function asState(saved, choice) {
  const picks = new Map(Object.entries(saved.picks || {}));
  return {
    ...fresh(),
    ...saved,
    picks,
    lastPick: choice && picks.has(choice) ? choice : null,
    usedEasy: saved.status === "training",
  };
}
async function sendMove(command, choice = null) {
  if (busy || !ranked || connectionLost) return;
  const ticket = ++generation;
  const repeated = choice === route.a || state.picks.has(choice);
  busy = true;
  syncStatus();
  try {
    const saved = await play(
      player,
      day.day,
      Boolean(route.c),
      command,
      choice,
      state.version
    );
    if (ticket !== generation) return;
    if (saved.status === "locked") {
      openTrip(todayTrip(), true);
      return;
    }
    state = asState(saved, choice);
    if (saved.status === "training") {
      ranked = false;
      easy = true;
      if (!sessions.has(cacheKey())) sessions.set(cacheKey(), state);
      state = sessions.get(cacheKey());
      state.usedEasy = true;
    }
    busy = false;
    render();
    if (saved.conflict && !done())
      feedback(
        "Atualizámos a partida com os passos guardados noutro dispositivo.",
        "clue"
      );
    else if (command === "pick" && !done()) pickFeedback(choice, repeated);
    if (done() && command === "pick")
      $("winTitle").focus({ preventScroll: true });
  } catch (error) {
    if (ticket !== generation) return;
    if (error?.message?.includes("ROUTE_DAY_CHANGED")) {
      today = calendar(new Date());
      refreshDay(true);
    } else syncFailure();
  }
}
function pickFeedback(k, repeated) {
  if (k === route.c) feedback(nameOf(k) + " está fechada.", "bad");
  else if (k === route.b)
    feedback("Ainda falta ligar o caminho à meta.", "bad");
  else if (k === route.a || (repeated && state.picks.get(k)))
    feedback("Essa comarca já está ligada.", "clue");
  else if (!state.picks.get(k))
    feedback(nameOf(k) + " ainda está por ligar. Completa o caminho.", "bad");
}
async function resultPoints() {
  const ticket = generation;
  const node = $("myPoints");
  node.textContent = "+" + state.points + " pontos · Ver classificaçom";
  try {
    const board = await leaderboard();
    if (ticket !== generation || !done() || !ranked) return;
    const mine = board.rows.find((row) => row.mine);
    if (!mine) return;
    const delta = mine.rank_delta;
    const change = delta ? " " + (delta > 0 ? "↑" : "↓") + Math.abs(delta) : "";
    node.textContent =
      "Hoje +" +
      mine.today_score +
      " · " +
      mine.total_score +
      " pontos no mês · #" +
      mine.rank +
      change;
  } catch {
    /* The score remains in the signed-in player's saved game. */
  }
}
$("retry").onclick = () => refreshDay();
$("playToday").onclick = () => {
  $("picker").close();
  followingDay = true;
  refreshDay(true);
};
function done() {
  return last(state.path) === route.b;
}
function detourFor(a, b) {
  if (followingDay && day && day.a === a && day.b === b) return day.c;
  const custom = alternate.get(keyOf(a, b));
  if (custom) return custom;
  const standard = games.find((pair) => pair[0] === a && pair[1] === b);
  if (standard) return standard[2];
  const toB = distances(b),
    toA = distances(a),
    n = toB.get(a);
  let most = null,
    best = n - 1;
  for (const k of codes) {
    if (k === a || k === b || toA.get(k) + toB.get(k) !== n) continue;
    const length = distances(b, k).get(a);
    if (length > best) {
      best = length;
      most = k;
    }
  }
  return most;
}
function heading() {
  const { a, b, c } = route;
  const idx = games.findIndex((pair) => pair[0] === a && pair[1] === b);
  $("when").textContent = followingDay
    ? day
      ? "Jogo do dia · " + day.day.slice(8) + "/" + day.day.slice(5, 7)
      : "Jogo do dia · " + today.label
    : idx >= 0
    ? "Viagem " + (idx + 1) + " de " + games.length
    : "O teu percurso";
  const title = direction(a, true) + " " + direction(b, false);
  $("title").className =
    title.length > 25 ? "longer" : title.length > 19 ? "long" : "";
  $("title").innerHTML =
    'Como chegar <br><span class="origin">' +
    direction(a, true) +
    '</span> <span class="dest">' +
    direction(b, false) +
    "<span>?</span></span>";
  $("avoidNotice").hidden = !c;
  $("goal").hidden = !!c;
  $("avoidNotice").innerHTML = c
    ? ui("detour") + "Sem passar por <b>" + nameOf(c) + "</b>."
    : "";
  $("normal").setAttribute("aria-pressed", String(!c));
  $("avoid").setAttribute("aria-pressed", String(!!c));
  $("avoid").hidden = !c && !detourFor(a, b);
  $("avoid").disabled = ranked && !c && !done();
  $("avoid").title = $("avoid").disabled
    ? "Completa primeiro o Clássico do dia"
    : "";
  $("playToday").innerHTML =
    ui("date") + "Jogo do dia · " + namePath([todayTrip().a, todayTrip().b]);
  $("easy").setAttribute("aria-checked", String(easy));
}
function track() {
  const { path } = state,
    progress = path.length - 1;
  const line =
    '<div class="link' +
    (done() ? " complete" : "") +
    '" aria-hidden="true">' +
    ui(done() ? "check" : "next") +
    "</div>";
  const pin = (k, symbol) =>
    '<div class="pin">' + ui(symbol) + "<span>" + nameOf(k) + "</span></div>";
  $("track").innerHTML = pin(route.a, "pin") + line + pin(route.b, "flag");
  $("journey").innerHTML = progress
    ? path
        .map(
          (k, i) =>
            '<span class="leg">' +
            (i ? "<span>→</span>" : "") +
            (i === progress ? "<b>" + nameOf(k) + "</b>" : nameOf(k)) +
            "</span>"
        )
        .join("")
    : "";
}
function feedback(text, cls = "") {
  $("feedback").textContent = text;
  $("feedback").className = cls;
}
function showLatestStep() {
  const journey = $("journey");
  journey.scrollLeft = journey.scrollWidth;
  journey.classList.toggle("has-earlier", journey.scrollLeft > 0);
}
$("journey").addEventListener("scroll", ({ currentTarget }) => {
  currentTarget.classList.toggle("has-earlier", currentTarget.scrollLeft > 0);
});
function render() {
  closeList(true);
  heading();
  track();
  const ended = done();
  $("active").hidden = ended;
  $("result").hidden = !ended;
  $("advance").hidden = !ended;
  $("restart").disabled =
    !ended &&
    (ranked || (!state.usedEasy && !state.clues && !state.picks.size));
  const restart = ranked && ended ? "Repetir em treino" : "Recomeçar";
  $("restart").innerHTML = ui("clock") + "<span>" + restart + "</span>";
  $("restart").setAttribute("aria-label", restart);
  $("restart").title = restart;
  $("myPoints").hidden = !ended || !ranked;
  syncStatus();
  const subject = ended ? "resultado" : "desafio";
  $("share").querySelector(".subject").textContent = " " + subject;
  $("share").setAttribute("aria-label", "Partilhar " + subject);
  available = ended ? [] : frontier(route, state.picks);
  if (ended) finish();
  else {
    $("winTitle").textContent = "";
    $("score").textContent = "";
    $("hint").disabled = !!state.hint;
    if (state.hint)
      feedback("Pista · Segue por " + nameOf(state.hint) + ".", "clue");
    else if (state.path.length > 1)
      feedback("Comarca ligada! Continua até à meta.", "good");
    else
      feedback(
        easy
          ? "Escolhe um nome ou toca no mapa."
          : "Liga a partida à meta de comarca em comarca."
      );
  }
  showLatestStep();
  drawMap();
}
async function attempt(k) {
  if (done() || !known(k) || busy || connectionLost) return;
  if (ranked) {
    await sendMove("pick", k);
    return;
  }
  if ($("map").classList.contains("large")) zoom(false);
  state.lastPick = k;
  const repeated = k === route.a || state.picks.has(k);
  if (!repeated) {
    state.picks.set(k, false);
    Object.assign(state, connect(route, state.picks, last(state.path), k));
    if (state.picks.get(k)) state.hint = null;
  }
  render();
  if (!done()) pickFeedback(k, repeated);
}
function perfectTrip() {
  return (
    done() &&
    state.path.length - 1 === limit &&
    !state.errors &&
    !state.clues &&
    !state.usedEasy
  );
}
function finish() {
  if (ranked) resultPoints();
  const actual = state.path.length - 1;
  $("winTitle").textContent = perfectTrip()
    ? "Viagem perfeita!"
    : "Chegaste " + direction(route.b, false) + "!";
  const summary = [
    amount(state.errors, "erro", "erros"),
    amount(state.clues, "pista", "pistas"),
    state.usedEasy ? "modo fácil" : "modo normal",
  ];
  $("score").innerHTML =
    "<strong>" +
    steps(actual) +
    (actual === limit
      ? ", o mínimo possível."
      : " · Mínimo de " + steps(limit)) +
    "</strong> " +
    summary.join(" · ");
  $("advance").innerHTML =
    (!route.c && detourFor(route.a, route.b)
      ? "Jogar o Desvio"
      : "Outra viagem") + ui("next");
}
function drawMap() {
  $("silhouette").style.display = easy ? "none" : "";
  const { path, picks, lastPick } = state;
  const here = last(path),
    end = route.b;
  // The SVG scales to the smaller of its two dimensions. Size labels and
  // markers using the actual map, even in a short landscape window.
  const { clientWidth, clientHeight } = $("atlas");
  const scale = Math.min(clientWidth / 1426, clientHeight / 1190) || 1;
  const fs = Math.min(68, Math.max(32, Math.round(12 / scale)));
  const rad = Math.min(44, Math.max(27, Math.round(9 / scale)));
  const center = (k) => land[k].x + "," + land[k].y;
  const correct = "#08774c",
    wrong = "#b8322b",
    goal = "#674598",
    start = "#125a9d";
  const outcomes = (k) =>
    k === route.c
      ? "fechada"
      : picks.get(k)
      ? "ligada"
      : done()
      ? "fora da rota"
      : "por ligar";
  const description = Array.from(
    picks.keys(),
    (k) => nameOf(k) + " · " + outcomes(k)
  );
  $("atlas").setAttribute(
    "aria-label",
    [
      easy ? "Mapa com as 51 comarcas da Galiza" : "Mapa da Galiza",
      "Partida · " + nameOf(route.a),
      "Meta · " + nameOf(end),
      "Percurso · " + namePath(path),
      ...description,
    ].join(". ")
  );
  // Endpoints are visible from the start, independently of guesses and scoring.
  const level = (k) =>
    k === lastPick
      ? 4
      : picks.get(k)
      ? 3
      : picks.has(k)
      ? 2
      : available.includes(k)
      ? 1
      : 0;
  const ordered = codes
    .filter((k) => easy || k === route.a || k === end || picks.has(k))
    .sort((x, y) => level(x) - level(y));
  $("regions").classList.toggle("playable", easy && !done());
  $("regions").innerHTML = ordered
    .map((k) => {
      const result = !picks.has(k) ? "" : picks.get(k) ? "correct" : "wrong";
      const base =
        k === route.a
          ? "origin"
          : k === end
          ? "end"
          : k === route.c
          ? "closed"
          : k === state.hint
          ? "tip"
          : easy && available.includes(k)
          ? "opt"
          : "";
      const title =
        nameOf(k) +
        (k === route.a ? " · Partida" : k === end ? " · Meta" : "") +
        (result ? " · " + outcomes(k) : "");
      return (
        '<path id="area-' +
        k +
        '" class="district ' +
        base +
        " " +
        result +
        '" d="' +
        land[k].d +
        '" data-k="' +
        k +
        '"' +
        (result ? ' data-result="' + result + '"' : "") +
        "><title>" +
        title +
        "</title></path>"
      );
    })
    .join("");
  const points = path.map(center).join(" ");
  const routeLine =
    '<polyline fill="none" stroke-linecap="round" stroke-linejoin="round" points="' +
    points +
    '"';
  $("routes").innerHTML =
    path.length > 1
      ? routeLine +
        ' stroke="white" stroke-width="17"/>' +
        routeLine +
        ' stroke="#17659c" stroke-width="9" stroke-dasharray="14 14"/>' +
        '<circle cx="' +
        land[route.a].x +
        '" cy="' +
        land[route.a].y +
        '" r="13" fill="#fff" stroke="#14679c" stroke-width="6"/>'
      : "";
  const labels = [],
    pins = done() ? [here] : [here, end];
  if (lastPick && picks.get(lastPick) === false && !pins.includes(lastPick))
    pins.push(lastPick);
  function label(k, col) {
    const { name, x, y } = land[k];
    const w = Math.round(fs * (0.57 * name.length + 1.28)),
      h = fs * 1.72,
      g = rad + 27;
    const trials = [
      [x + g, y - h / 2],
      [x - w - g, y - h / 2],
      [x - w / 2, y - g - h],
      [x - w / 2, y + g],
      [x + g, y - h - 5],
      [x - w - g, y - h - 5],
      [x + g, y + 5],
      [x - w - g, y + 5],
    ];
    let best,
      low = Infinity;
    for (const [l, t] of trials) {
      if (t < -44 || t + h > 1110 || l < -55 || l + w > 1340) continue;
      if (
        labels.some(
          ([a, b, c, d]) =>
            a < l + w + 5 && c > l - 5 && b < t + h + 5 && d > t - 5
        )
      )
        continue;
      let cost = 0;
      for (const j of codes) {
        if (j === k) continue;
        const p = land[j],
          dist = Math.hypot(
            Math.max(l - p.x, 0, p.x - l - w),
            Math.max(t - p.y, 0, p.y - t - h)
          );
        cost +=
          Math.max(0, 55 - dist) *
          (pins.includes(j)
            ? 70
            : picks.has(j)
            ? 25
            : easy && (available.includes(j) || j === route.c)
            ? 12
            : path.includes(j)
            ? 6
            : 0);
      }
      if (cost < low) {
        low = cost;
        best = [l, t, l + w, t + h];
      }
    }
    if (!best || low > 260) return "";
    labels.push(best);
    const [l, t] = best;
    return (
      '<rect x="' +
      l +
      '" y="' +
      t +
      '" width="' +
      w +
      '" height="' +
      h +
      '" rx="13" fill="' +
      col +
      '" stroke="white" stroke-width="4"/><text x="' +
      (l + w / 2) +
      '" y="' +
      (t + h / 2 + fs * 0.34) +
      '" fill="white" text-anchor="middle" font-size="' +
      fs +
      '" letter-spacing="-1">' +
      name +
      "</text>"
    );
  }
  function marker(k, col, symbol, r) {
    const size = Math.round(r * 0.71);
    return (
      '<g transform="translate(' +
      center(k) +
      ')"><circle r="' +
      r +
      '" fill="' +
      col +
      '" stroke="white" stroke-width="5"/><use href="#i-' +
      symbol +
      '" x="-' +
      size +
      '" y="-' +
      size +
      '" width="' +
      2 * size +
      '" height="' +
      2 * size +
      '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>'
    );
  }
  let signs = "",
    marks = "";
  if (easy && route.c && !picks.has(route.c))
    marks += marker(route.c, "#72503f", "x", 23);
  for (const [k, ok] of picks) {
    marks += marker(
      k,
      ok ? correct : wrong,
      ok ? "check" : "x",
      pins.includes(k) ? rad : Math.round(rad * 0.75)
    );
  }
  for (const k of pins) {
    const col = picks.get(k)
      ? correct
      : k === end
      ? goal
      : k === here
      ? start
      : wrong;
    signs += label(k, col);
    if (!picks.has(k)) marks += marker(k, col, k === end ? "flag" : "pin", rad);
  }
  $("signs").innerHTML = signs + marks;
  $("legend").classList.toggle("outlineMode", !easy || done());
  const key =
    '<span class="key correct">' +
    ui("check") +
    'Ligada</span><span class="key wrong">' +
    ui("x") +
    (done() ? "Fora da rota" : "Por ligar") +
    "</span>";
  $("legend").innerHTML = picks.size
    ? (easy && !done() ? "Vizinhas" : "") + key
    : easy
    ? "Comarcas vizinhas"
    : ui("pin") + "Galiza";
}
function zoom(on) {
  closeList();
  document.body.classList.toggle("zoom", on);
  $("map").classList.toggle("large", on);
  $("enlarge").setAttribute("aria-label", on ? "Fechar mapa" : "Ampliar mapa");
  $("enlarge").innerHTML = ui(on ? "x" : "max");
  for (const el of document.querySelectorAll("header,.intro,.route-info,.play"))
    el.inert = on;
  if (on) {
    $("enlarge").focus();
    const panel = $("map");
    panel.scrollLeft =
      ((land[last(state.path)].x + 70) / 1426) * panel.scrollWidth -
      panel.clientWidth / 2;
  } else $("map").scrollLeft = 0;
  drawMap();
}
function challengeText() {
  const { a, b, c } = route;
  const perfect = perfectTrip();
  const lines = [
    perfect ? "🏆 Logaliza · Viagem perfeita!" : "🧭 Desafio Logaliza",
    "📍 " + nameOf(a) + " → " + nameOf(b) + " 🏁",
  ];
  if (c) lines.push("🚧 Sem passar por " + nameOf(c));
  lines.push("");
  if (!done()) {
    lines.push("🔥 Consegues descobrir o caminho mais curto sem pedir pistas?");
  } else if (perfect) {
    lines.push(
      "🎯 " + steps(limit) + " · Sem pistas, sem erros e sem modo fácil!",
      "",
      "🔥 Também consegues à primeira?"
    );
  } else {
    lines.push(
      "🏁 Cheguei em " + steps(state.path.length - 1) + "!",
      "🧭 " +
        (state.usedEasy ? "Modo fácil" : "Modo normal") +
        " · " +
        amount(state.errors, "erro", "erros") +
        " · " +
        amount(state.clues, "pista", "pistas"),
      ""
    );
    lines.push(
      state.usedEasy
        ? "🔥 Agora é contigo! Consegues sem o modo fácil?"
        : state.path.length - 1 > limit
        ? "🔥 Consegues chegar em menos passos?"
        : state.clues
        ? "🔥 Consegues fazer o caminho sem pistas?"
        : "🔥 Bate a minha marca! Chegas sem erros?"
    );
  }
  lines.push(urlFor(a, b, c));
  return lines.join("\n");
}
function shareDialog() {
  $("copy").value = challengeText();
  $("copied").textContent =
    "O enlace abre a mesma viagem sem revelar o caminho.";
  $("send").hidden = typeof navigator.share !== "function";
  $("sharing").showModal();
  $("copy").style.height = "auto";
  $("copy").style.height = $("copy").scrollHeight + 6 + "px";
  $("copyText").focus({ preventScroll: true });
}
function manualCopy() {
  $("copy").focus();
  $("copy").select();
  $("copy").setSelectionRange(0, $("copy").value.length);
  $("copied").textContent =
    "Selecionámos o texto. Usa a opçom Copiar do teu dispositivo.";
}
$("copyText").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("copy").value);
    $("copied").textContent = "Desafio copiado! Já o podes enviar.";
  } catch (e) {
    manualCopy();
  }
};
$("send").onclick = async () => {
  try {
    await navigator.share({ text: $("copy").value });
  } catch (e) {
    if (e.name !== "AbortError") manualCopy();
  }
};
function fillPicker() {
  $("list").innerHTML = games
    .map(([a, b], i) => {
      const active = a === route.a && b === route.b;
      const label = "<small>" + (i + 1) + "</small>";
      return (
        '<button data-idx="' +
        i +
        '" aria-current="' +
        active +
        '">' +
        label +
        "<span>" +
        namePath([a, b]) +
        "</span>" +
        ui("next") +
        "</button>"
      );
    })
    .join("");
}
function openPicker() {
  fillPicker();
  $("picker").showModal();
}
function validate() {
  const a = $("origin").value,
    b = $("destination").value,
    block = $("closed").value || null;
  const next = makeTrip(a, b, block);
  $("begin").disabled = !next;
  $("editorStatus").className = next ? "" : "bad";
  $("editorStatus").textContent = next
    ? "Percurso pronto para jogar."
    : a === b
    ? "Escolhe duas comarcas diferentes."
    : block === a || block === b
    ? "Nom podes fechar a partida nem a meta."
    : "Esta comarca corta todos os caminhos. Escolhe outra.";
  return next;
}
function edit() {
  $("picker").close();
  const list = codes
    .map((k) => '<option value="' + k + '">' + nameOf(k) + "</option>")
    .join("");
  $("origin").innerHTML = list;
  $("destination").innerHTML = list;
  $("closed").innerHTML = '<option value="">Nenhumha</option>' + list;
  $("origin").value = route.a;
  $("destination").value = route.b;
  $("closed").value = route.c || "";
  validate();
  $("editor").showModal();
}
$("newTrip").onclick = edit;
$("create").onchange = validate;
$("swap").onclick = () => {
  const was = $("origin").value;
  $("origin").value = $("destination").value;
  $("destination").value = was;
  validate();
};
$("create").onsubmit = (e) => {
  e.preventDefault();
  const next = validate();
  if (next) {
    $("editor").close();
    openTrip(next);
  }
};
$("list").onclick = (e) => {
  const el = e.target.closest("button[data-idx]");
  if (!el) return;
  const i = Number(el.dataset.idx),
    [a, b] = games[i];
  $("picker").close();
  openTrip(makeTrip(a, b));
};
$("choose").onclick = openPicker;
$("help").onclick = () => $("instructions").showModal();
$("normal").onclick = () => {
  if (route.c) openTrip(makeTrip(route.a, route.b), followingDay);
};
function avoid() {
  if (route.c) return;
  const c = detourFor(route.a, route.b);
  // Giving up the Classic also makes today's linked Detour practice-only.
  if (c)
    openTrip(
      makeTrip(route.a, route.b, c),
      followingDay && (!player || ranked)
    );
}
$("avoid").onclick = avoid;
$("forfeit").onclose = () => {
  if ($("forfeit").returnValue === "train" && ranked && !done())
    sendMove("easy");
};
$("easy").onclick = () => {
  if (ranked && !done()) {
    $("forfeit").returnValue = "cancel";
    $("forfeit").showModal();
    return;
  }
  easy = !easy;
  if (easy && !done()) state.usedEasy = true;
  render();
};
$("hint").onclick = () => {
  if (state.hint || done()) return;
  if (ranked) {
    sendMove("hint");
    return;
  }
  state.hint = available
    .filter((k) => dist.has(k))
    .sort((a, b) => dist.get(a) - dist.get(b) || a.localeCompare(b))[0];
  if (!state.hint) return;
  state.clues++;
  render();
};
// The menu always starts from the complete atlas, never the current neighbours.
const input = $("comarca"),
  options = $("options"),
  popup = $("popup");
const normalize = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "");
const touchPointer = () =>
  typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches;
const aliases = {
  COR: ["Coruña", "Coruna", "A Coruña"],
  COM: ["Santiago", "Santiago de Compostela"],
  MAS: ["Mariñas"],
  DEC: ["Deza"],
  ARC: ["Arzúa"],
  TCH: ["A Terra Chá"],
  CAR: ["Carballiño", "O Carballiño"],
  SAL: ["O Salnés"],
  MOR: ["O Morrazo"],
  BAM: ["Baixo Miño"],
  BAR: ["Barbanza"],
  BER: ["Bergantiños"],
  TAV: ["Tabeirós"],
  CHA: ["Chantada"],
  ULH: ["Ulloa"],
  MAR: ["Mariña"],
  TNA: ["Navia Eo"],
  PAR: ["Paradanta"],
  VDO: ["Valdeorras"],
};
const names = {};
for (const code of codes)
  names[code] = [nameOf(code), ...(aliases[code] || [])].map(normalize);
let matches = [],
  cursor = -1;
function matching(text) {
  const term = normalize(text);
  if (!text.trim()) return codes;
  if (!term) return [];
  return codes.filter((k) => names[k].some((n) => n.includes(term)));
}
function matchCode() {
  const term = normalize(input.value);
  if (!term) return null;
  const exact = codes.find((k) => names[k].includes(term));
  if (exact) return exact;
  const results = matching(input.value);
  return results.length === 1 ? results[0] : null;
}
function setExpanded(open) {
  for (const el of [input, $("drop")])
    el.setAttribute("aria-expanded", String(open));
  $("drop").setAttribute(
    "aria-label",
    open ? "Fechar lista" : "Mostrar todas as comarcas"
  );
  input.parentElement.classList.toggle("open", open);
  popup.hidden = !open;
}
function closeList(reset = false) {
  setExpanded(false);
  input.removeAttribute("aria-activedescendant");
  cursor = -1;
  if (reset) {
    input.value = "";
    input.removeAttribute("aria-invalid");
  }
}
function positionList() {
  if (popup.hidden) return;
  const rect = $("selectArea").getBoundingClientRect();
  const v = window.visualViewport;
  const top = v ? v.offsetTop : 0;
  const below = top + (v ? v.height : innerHeight) - rect.bottom - 16;
  const above = rect.top - top - 16;
  const up = below < 215 && above > below;
  popup.classList.toggle("above", up);
  popup.style.setProperty(
    "--height",
    Math.max(92, Math.min(266, Math.floor(up ? above : below))) + "px"
  );
}
function highlight(index) {
  const old = options.querySelector('[aria-selected="true"]');
  if (old) old.setAttribute("aria-selected", "false");
  cursor = index;
  const el = options.children[cursor];
  if (!el) {
    input.removeAttribute("aria-activedescendant");
    return;
  }
  el.setAttribute("aria-selected", "true");
  input.setAttribute("aria-activedescendant", el.id);
  if (el.offsetTop < options.scrollTop) options.scrollTop = el.offsetTop;
  else if (
    el.offsetTop + el.offsetHeight >
    options.scrollTop + options.clientHeight
  )
    options.scrollTop = el.offsetTop + el.offsetHeight - options.clientHeight;
}
function showList(all = false) {
  if (done()) return;
  matches = matching(all ? "" : input.value);
  options.innerHTML = matches
    .map((k) => {
      const result = !state.picks.has(k)
        ? ""
        : state.picks.get(k)
        ? "correct"
        : "wrong";
      const note = state.path.includes(k)
        ? k === last(state.path)
          ? "Aqui"
          : "Percorrida"
        : route.c === k
        ? "Fechada"
        : state.hint === k
        ? "Pista"
        : state.picks.get(k)
        ? "Ligada"
        : state.missed.includes(k)
        ? "Por ligar"
        : "";
      const mark =
        result === "correct"
          ? "✓ "
          : result === "wrong" && state.hint !== k
          ? "× "
          : "";
      const info = mark + (note || (result === "wrong" ? "Tentada" : ""));
      return (
        '<li id="opt-' +
        k +
        '" role="option" aria-selected="false" data-k="' +
        k +
        '"><span>' +
        nameOf(k) +
        "</span>" +
        (info
          ? '<small class="' +
            (state.hint === k ? "hint" : result) +
            '">' +
            info +
            "</small>"
          : "") +
        "</li>"
      );
    })
    .join("");
  $("none").hidden = matches.length !== 0;
  setExpanded(true);
  positionList();
  options.scrollTop = 0;
  highlight(
    matches.findIndex((k) => names[k].includes(normalize(input.value)))
  );
}
function selectName(k) {
  if (!known(k)) return;
  input.value = nameOf(k);
  input.removeAttribute("aria-invalid");
  closeList();
}
input.addEventListener("click", () => {
  const selected = codes.some((k) => nameOf(k) === input.value);
  if (selected) input.select();
  showList(selected);
});
input.addEventListener("input", () => {
  input.removeAttribute("aria-invalid");
  showList();
});
$("drop").onclick = () => (popup.hidden ? showList(true) : closeList());
options.onmousedown = (e) => e.preventDefault();
options.onclick = (e) => {
  const li = e.target.closest("[role=option]");
  if (li) {
    selectName(li.dataset.k);
    if (touchPointer()) input.blur();
  }
};
options.onpointermove = (e) => {
  const li = e.target.closest("[role=option]");
  if (
    li &&
    e.pointerType === "mouse" &&
    cursor !== matches.indexOf(li.dataset.k)
  )
    highlight(matches.indexOf(li.dataset.k));
};
function navigateList(e) {
  if (e.isComposing) return;
  if (e.key === "Escape" && !popup.hidden) {
    e.preventDefault();
    closeList();
    return;
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (popup.hidden) showList(true);
    if (matches.length) {
      const next =
        cursor < 0
          ? e.key === "ArrowDown"
            ? 0
            : matches.length - 1
          : cursor + (e.key === "ArrowDown" ? 1 : -1);
      highlight((next + matches.length) % matches.length);
    }
  } else if (e.key === "Enter" && !popup.hidden && cursor >= 0) {
    if (
      names[matches[cursor]].includes(normalize(input.value)) &&
      document.activeElement === input
    )
      return;
    e.preventDefault();
    selectName(matches[cursor]);
    input.focus({ preventScroll: true });
  }
}
input.addEventListener("keydown", navigateList);
$("drop").addEventListener("keydown", navigateList);
document.addEventListener("pointerdown", (e) => {
  if (!popup.hidden && !$("selectArea").contains(e.target)) closeList();
});
document.addEventListener("focusin", (e) => {
  if (!popup.hidden && !$("selectArea").contains(e.target)) closeList();
});
window.addEventListener("scroll", positionList, { passive: true });
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", positionList);
  window.visualViewport.addEventListener("scroll", positionList);
}
$("move").onsubmit = async (e) => {
  e.preventDefault();
  if (done()) return;
  const k = matchCode();
  if (!k) {
    input.focus({ preventScroll: true });
    showList();
    input.setAttribute("aria-invalid", "true");
    feedback(
      matches.length
        ? "Escolhe um nome da lista para avançar."
        : "Nom há umha comarca com esse nome.",
      "bad"
    );
    return;
  }
  const byKeyboard = document.activeElement === input;
  if (byKeyboard && touchPointer()) input.blur();
  closeList(true);
  await attempt(k);
  if (done()) $("winTitle").focus({ preventScroll: true });
  else if (byKeyboard && !touchPointer()) input.focus({ preventScroll: true });
};
$("atlas").onclick = (e) => {
  const el = e.target.closest("path[data-k]");
  if (!easy || !el || done()) return;
  attempt(el.dataset.k);
};
$("enlarge").onclick = () => zoom(!$("map").classList.contains("large"));
$("share").onclick = shareDialog;
$("restart").onclick = () => {
  if (ranked && !done()) return;
  ++generation;
  ranked = false;
  followingDay = false;
  state = fresh();
  state.usedEasy = easy;
  sessions.set(cacheKey(), state);
  render();
};
$("advance").onclick = () => {
  if (!route.c && detourFor(route.a, route.b)) avoid();
  else openPicker();
};
for (const el of document.querySelectorAll(".close"))
  el.onclick = () => el.closest("dialog").close();
for (const el of document.querySelectorAll("dialog"))
  el.addEventListener("click", (e) => {
    if (e.target !== el) return;
    const box = el.getBoundingClientRect();
    if (
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    )
      el.close();
  });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("map").classList.contains("large")) zoom(false);
});
$("enlarge").innerHTML = ui("max");
startLocation();
busy = true;
syncStatus();
if (input && $("title").textContent) {
  $("lite").hidden = true;
  $("interactive").hidden = false;
  window.addEventListener("popstate", () => {
    resetDialogs();
    startLocation();
  });
  window.addEventListener("resize", () => {
    showLatestStep();
    drawMap();
    positionList();
  });
  window.addEventListener("pageshow", updateDay);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      updateDay();
      if (!busy && ranked && !done() && !connectionLost) sendMove("read");
    }
  });
  window.setInterval(updateDay, 30000);
}
