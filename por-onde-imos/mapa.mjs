import { atlas, coast } from "./atlas.mjs";
import { codes, done, goal, last, marks, nameOf } from "./percursos.mjs";
import { areaStyle, avoided, locationOnAtlas, onAtlas, reached, revealed, trace, waypoint } from "./paisagem.mjs";

const el = id => document.getElementById(id);
const svg = el("atlas");
const chart = el("chart");
const areas = new Map();
const sea = { x: -80, y: -80, w: 1430, h: 1240 };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let zoom = 1, dx = 0, dy = 0, finger, focus, selected;
let playing = true, easy = false, previousGame, previousPath = [];

function placeNames() {
  return codes.map(code => {
    const { name } = atlas[code];
    const x = atlas[code].x + ({SAL:-11,PON:4,CND:-4,PAR:5,TCA:-8,TTR:7,CAL:-4,TAV:5}[code] || 0);
    const y = atlas[code].y + ({SAL:-12,PON:1,PAR:-8,TTR:7,TCA:-5}[code] || 0);
    const split = name.replace("Terra de ", "Terra de|").replace("Costa da ", "Costa da|")
      .replace("Vale do ", "Vale do|").replace("Baixo ", "Baixo|").replace("Baixa ", "Baixa|")
      .replace("Ponte ", "Ponte|").replace("Muros-", "Muros-|").replace("Monte ", "Monte|");
    const rows = split.split("|");
    const width = { MOR: 50, VIG: 54, CAL: 55, TMO: 63, PAR: 66, SAL: 58, PON: 58, CAR: 80, CND: 69, BAR: 73, RIB: 75, BAL: 69, TAV: 76, MUR: 66, ARC: 55, ULH: 67, COR: 88, ORD: 80, TME: 76, COM: 111, EUM: 54 }[code] || 97;
    return rows.map((row, i) => {
      const rowWidth = Math.min(row.length * 11.6, width);
      const pos = y + 6 + (i - (rows.length - 1) / 2) * 21;
      return '<text x="'+x+'" y="'+pos+'" text-anchor="middle" textLength="'+rowWidth+'" lengthAdjust="spacingAndGlyphs">'+row+'</text>';
    }).join("");
  }).join("");
}

// Mantém o nome dentro do mapa e procura deixar livres os centros das
// comarcas vizinhas. As duas etiquetas nunca bloqueiam os toques no mapa.
function pins(game, path, finished, misses, visiblePoints, nextIndex) {
  const size = clamp(12.1 * Math.max(sea.w / svg.clientWidth, sea.h / svg.clientHeight),32,122);
  const matrix=svg.getScreenCTM();
  // Quando o teclado encurta o mapa, podemos usar o espaço dos lados
  // para manter o texto legível sem ocultar as comarcas assinaladas.
  const sideRoom=Math.max(0,(svg.clientWidth/matrix.a-sea.w)/2-18);
  const labels=[...document.querySelectorAll("#labels:not([hidden]), .zoom")].map(node=>{
    const box=node.getBoundingClientRect();
    return [(box.left-matrix.e)/matrix.a, (box.top-matrix.f)/matrix.d,
      (box.right-matrix.e)/matrix.a, (box.bottom-matrix.f)/matrix.d];
  });
  const obstacle=el("avoided").querySelector("rect")?.getBBox();
  if (obstacle) labels.push([obstacle.x,obstacle.y,obstacle.x+obstacle.width,obstacle.y+obstacle.height]);
  const endpoints = nextIndex ? [path[nextIndex],goal(game)] : finished ? [last(path)] : [last(path),goal(game)];
  return endpoints.map((code, i) => {
    const {name} = atlas[code];
    const stop=game.passages?.at(i ? -1 : nextIndex || path.length-1);
    const [x,y]=stop ? locationOnAtlas(last(stop.sites)) : [atlas[code].x,atlas[code].y];
    const color = i ? "var(--ink)" : nextIndex ? "var(--solution)" : path.length > 1 ? "var(--success)" : "var(--accent)";
    const rad = Math.min(42,size * .64), gap = rad + 22, h = size * 1.7;
    const w = size * (name.length * .56 + 1.18);
    const trials = [[x+gap,y-h/2],[x-w-gap,y-h/2],[x-w/2,y-gap-h],[x-w/2,y+gap],
      [x+gap*.68,y-h-gap*.68],[x-gap*.68-w,y-gap*.68-h],[x+gap*.68,y+gap*.68],[x-gap*.68-w,y+gap*.68],
      [x-w*.2,y-gap-h],[x-w*.8,y-gap-h],[x-w*.2,y+gap],[x-w*.8,y+gap],
      [x+gap,y-h*1.65],[x-w-gap,y-h*1.65],[x+gap,y+h*.65],[x-w-gap,y+h*.65]];
    if (sideRoom>100) {
      const top=clamp(y-h/2,-48,1120-h);
      trials.push([x+gap,top],[x-w-gap,top]);
    }
    const cost = ([a,b]) => {
      let penalty = 0;
      if (a < -64-sideRoom || b < -62 || a+w > 1334+sideRoom || b+h > 1130) penalty += 1e7;
      if (b < 148 && a+w > 1145) penalty += 1400;
      if (finished && game.id === "tambre" && b < 492) penalty += 1300;
      if (path.length > 1) {
        for (const [px,py] of visiblePoints) if (px > a-8 && px < a+w+8 && py > b-8 && py < b+h+8) penalty += 90;
      }
      if (labels.some(([l,t,r,d]) => a < r+11 && a+w > l-11 && b < d+11 && b+h > t-11)) penalty += 1e6;
      for (const k of codes) {
        const p = atlas[k];
        const distance = Math.hypot(p.x - clamp(p.x,a,a+w), p.y - clamp(p.y,b,b+h));
        if (distance < rad+9) {
          if (endpoints.includes(k) || misses.includes(k)) penalty += 1e5;
          else if (path.includes(k)) penalty += 290;
          else if (game.route?.[path.length] === k || atlas[last(path)].near.includes(k)) penalty += 150;
          else penalty += 1 + (rad+9-distance);
        }
      }
      return penalty;
    };
    let [left,top,penalty] = trials.map(coords=>[...coords,cost(coords)]).sort((a,b)=>a[2]-b[2])[0];
    // Duas comarcas próximas de um canto podem ficar sem sítio livre
    // imediato. Experimenta também os lados dos controlos e dos rótulos.
    if (penalty>=1e5) {
      const xs=[x-w/2,x-w-gap,x+gap,-62-sideRoom,1332+sideRoom-w];
      const ys=[y-h/2,y-h-gap,y+gap,-58,1126-h];
      for (const [l,t,r,d] of labels) {
        xs.push(l-w-17,r+17);
        ys.push(t-h-17,d+17);
      }
      for (const a of xs) for (const b of ys) {
        const score=cost([a,b])+Math.hypot(x-a-w/2,y-b-h/2);
        if (score<penalty) [left,top,penalty]=[a,b,score];
      }
    }
    labels.push([left,top,left+w,top+h]);
    const failed = misses.includes(code);
    const symbol = failed ? "x" : i ? "flag" : nextIndex ? "right" : finished || path.length>1 ? "ok" : "pin";
    const side = rad * 1.22;
    return '<path d="M'+x+' '+y+' L'+(left+w/2)+' '+(top+h/2)+'" stroke="'+color+'" stroke-width="8"/>'+
      '<rect x="'+left+'" y="'+top+'" width="'+w+'" height="'+h+'" rx="14" fill="'+color+'" stroke="white" stroke-width="4"/>'+
      '<text x="'+(left+w/2)+'" y="'+(top+h/2+size*.35)+'" text-anchor="middle" fill="white" font-size="'+size+'">'+name+'</text>'+
      '<circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+(failed ? "var(--error)" : color)+'" stroke="white" stroke-width="6"/>'+
      '<use href="#i-'+symbol+'" x="'+(x-side/2)+'" y="'+(y-side/2)+'" width="'+side+'" height="'+side+'" fill="none" stroke="white" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/>';
  }).join("");
}

const pointList = points => points.map(([x,y]) => x.toFixed(2)+","+y.toFixed(2)).join(" ");
const pathColors = { ap9:"#1654ad", n541:"#aa242c", raia:"#643598", fronteira:"#643598", seseio:"#067591" };
const inks = {wave:"#0071c3", train:"#4e385b", walk:"#8c4900"};

function renderTrail(game, legs, advance) {
  if (!legs.length) return "";
  const solid=!!trace(game);
  const ink=pathColors[game.id] || inks[game.symbol] || "#174a61";
  const points = legs.flat();
  function line(pts, animate) {
    if (pts.length < 2) return "";
    const shape = '<polyline points="'+pointList(pts)+'" '+
      (animate ? 'class="newLeg" pathLength="1" stroke-dasharray="1" ' : '');
    return shape+'stroke="white" stroke-width="17"/>'+shape+'stroke="'+ink+'" stroke-width="10" '+
      (solid ? '' : 'stroke-dasharray="4 16"')+'/>';
  }
  const route = advance > 0 && solid
    ? line(legs.slice(0,-advance).flat(),false) + line(legs.slice(-advance).flat(),true)
    : line(points,false);
  const stops = solid ? [points[0],last(points)] : [points[0],...legs.map(last)];
  const close=game.ring && legs.length===game.route.length-1 ? line([last(points),points[0]],false) : "";
  return close + route + stops.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="10" fill="white" stroke="'+ink+'" stroke-width="6"/>').join("");
}

function renderObstacle(feature) {
  if (!feature) return "";
  const ridge = !!feature.polygon;
  const points = feature.polygon || feature.river;
  const shape = pointList(points);
  const ink = ridge ? "#994219" : "#0067b4";
  const symbol = ridge
    ? '<polygon points="'+shape+'" fill="url(#barred)" stroke="'+ink+'" stroke-width="6" stroke-linejoin="round"/>'
    : '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><polyline points="'+shape+'" stroke="#fff" stroke-width="17"/><polyline points="'+shape+'" stroke="'+ink+'" stroke-width="10"/></g>';
  const ancares=feature.name==="ZEPA dos Ancares";
  const [x,y] = ancares ? [976,547] : ridge ? [389,678] : [279,447];
  const size = clamp(10.5 * Math.max(sea.w/svg.clientWidth,sea.h/svg.clientHeight),30,58);
  const w = size*(feature.name.length*.55+1.1), h = size*1.65;
  const left=ancares ? Math.min(906,1324-w) : ridge ? 468 : 48, top=ancares ? 242 : ridge ? 683 : 258;
  return symbol+'<path d="M'+x+' '+y+' L'+(left + (ridge ? 6 : w*.68))+' '+(top+h/2)+'" stroke="'+ink+'" stroke-width="5"/>'+
    '<rect x="'+left+'" y="'+top+'" width="'+w+'" height="'+h+'" rx="13" fill="'+ink+'" stroke="white" stroke-width="4"/>'+
    '<text x="'+(left+w/2)+'" y="'+(top+h/2+size*.35)+'" text-anchor="middle" fill="white" font-size="'+size+'">'+feature.name+'</text>';
}

function renderFeature(game,path,finished) {
  const part=reached(game,path);
  if (game.id==="dorsal" && path.length>1) {
    // Estaca de Bares, Cova da Serpe, Farelo, Testeiro e Faro de Aviom.
    const summits=[[1040.78,406.52],[959.29,758.52],[944.82,924.77],[852.8,1028.51],[829.61,1147.62]];
    const show=[true,...marks(game,path).map(m=>!!m.code),finished];
    return summits.map((p,i)=>{
      if (!show[i]) return "";
      const [x,y]=onAtlas(p);
      return '<g transform="translate('+x+' '+y+')" stroke-linejoin="round"><path d="M-21 7 0-27 21 7Z" stroke="white" stroke-width="8" fill="#994916"/><path d="M-7-13 0-24 7-13" fill="white"/></g>';
    }).join("");
  }
  if (!part) return "";
  if (part.basin) {
    const land=finished ? '<use href="#shapes"/>' : path.map(k=>'<path d="'+atlas[k].d+'"/>').join("");
    const mask='<defs><clipPath id="watershed">'+land+'</clipPath></defs>';
    return mask+'<polygon clip-path="url(#watershed)" points="'+pointList(part.basin)+'" fill="#1682b7" fill-opacity=".09" stroke="#1b79a5" stroke-dasharray="14 8" stroke-width="5"/>';
  }
  const water=!!part.river;
  const line=pointList(part.river || part.road);
  const stroke=water?"#0477c3":game.rande?"#184ead":"#9d5506";
  return '<polyline points="'+line+'" stroke="white" stroke-width="20"/>'+
    '<polyline points="'+line+'" stroke="'+stroke+'" stroke-width="12"/>';
}

function pastTrip(state) {
  if (!state.previous) return "";
  const points=pointList(revealed({id:"rande"},state.previous.path).flat());
  return '<polyline points="'+points+'" stroke="white" stroke-width="15"/>'+
    '<polyline points="'+points+'" stroke="#8f6738" stroke-width="8" stroke-dasharray="15 12"/>';
}

export function paint(game, state, showBorders, solution) {
  highlight();
  const path=solution || state.path;
  const misses=solution ? state.misses.filter(k=>!path.includes(k)) : state.misses;
  const nextIndex=solution ? state.path.length : 0;
  const finished = done(game, path);
  const advance = game.id === previousGame && previousPath.every((code,i) => code === path[i])
    ? path.length - previousPath.length : 0;
  playing = !finished;
  easy = showBorders;
  svg.classList.toggle("easy",easy);
  el("labels").hidden = !easy;
  if (!easy) {
    el("names").setAttribute("hidden","");
    el("labels").setAttribute("aria-pressed","false");
  }
  for (const [code, area] of areas) {
    const cls = solution && !state.path.includes(code) && path.includes(code)
      ? code===goal(game) ? "destination" : "remaining"
      : areaStyle(game, {path,misses}, code);
    area.setAttribute("class", "area " + cls + (finished ? " finished" : ""));
  }
  for (const k of [goal(game),...misses,...path]) el("regions").appendChild(areas.get(k));
  const legs = revealed(game,path);
  if (previousGame !== game.id || previousPath.length !== path.length || previousPath.some((k,i)=>k!==path[i])) {
    el("trail").innerHTML=renderTrail(game,legs,solution ? 0 : advance);
    el("past").innerHTML=pastTrip(state);
    el("terrain").innerHTML=renderFeature(game,path,finished);
  }
  el("errors").innerHTML = misses.map(k => '<g transform="translate('+atlas[k].x+' '+atlas[k].y+')">'+
    '<circle r="19" fill="var(--error)" stroke="white" stroke-width="4"/>'+
    '<path d="M-7-7 7 7M-7 7 7-7" stroke="white" stroke-linecap="round" stroke-width="6"/></g>').join("");
  const feature = avoided(game,path);
  el("avoided").innerHTML = renderObstacle(feature);
  const caption=finished && game.ring && !misses.includes(game.ring) ?
    '<g transform="translate('+waypoint(game.ring).join(" ")+')"><circle r="23" fill="#455e94" stroke="white" stroke-width="5"/><use href="#i-loop" x="-14" y="-14" width="28" height="28" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>' : "";
  el("markers").innerHTML=caption+pins(game,path,finished,misses,legs.flat(),nextIndex);
  svg.setAttribute("aria-label", [
    "Mapa da Galiza" + (easy ? " com as fronteiras das comarcas" : ""),
    "Partida em " + nameOf(path[0]) + " e meta em " + nameOf(goal(game)),
    "Percurso até agora. " + state.path.map(nameOf).join(", "),
    solution ? "Soluçom a partir daqui. "+path.slice(nextIndex).map(nameOf).join(", ") : "",
    misses.length ? "Erros. "+misses.map(nameOf).join(", ") : "",
    feature?.name || reached(game,path)?.name,
  ].filter(Boolean).join(". "));
  const wrong = state.tried.at(-1);
  const nextFocus = wrong || last(path);
  if (focus !== nextFocus || finished) {
    focus = nextFocus;
    center(finished ? 1 : zoom);
  } else transform();
  previousGame = game.id;
  previousPath = [...path];
}

function highlight(code) {
  if (selected) {
    areas.get(selected).classList.remove("over");
  }
  el("tip").hidden = true;
  selected = code;
  if (easy && code && playing && !areas.get(code).matches(".origin,.destination,.banned,.visited,.err")) {
    areas.get(code).classList.add("over");
  }
}

function transform() {
  dx = clamp(dx, (sea.x+sea.w)*(1-zoom), sea.x*(1-zoom));
  dy = clamp(dy, (sea.y+sea.h)*(1-zoom), sea.y*(1-zoom));
  chart.setAttribute("transform", "translate("+dx+" "+dy+") scale("+zoom+")");
  svg.classList.toggle("zoomed", zoom > 1);
  el("out").disabled = zoom === 1;
  el("in").disabled = zoom === 3;
  el("markers").style.display = (easy && !el("names").hasAttribute("hidden")) ? "none" : "";
}

export function center(level = 1) {
  zoom = level;
  const {x, y} = atlas[focus];
  dx = sea.x + sea.w/2 - zoom*x;
  dy = sea.y + sea.h/2 - zoom*y;
  transform();
}

export function setupMap() {
  el("shapes").setAttribute("d",coast);
  for (const code of codes) {
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", atlas[code].d);
    path.dataset.code = code;
    areas.set(code, path);
    el("regions").appendChild(path);
  }
  el("names").innerHTML = placeNames();
  el("labels").onclick = () => {
    const on = el("names").hasAttribute("hidden");
    el("names").toggleAttribute("hidden", !on);
    el("labels").setAttribute("aria-pressed", String(on));
    transform();
  };
  el("in").onclick = () => center(zoom+1);
  el("out").onclick = () => center(zoom-1);
  svg.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    finger = { x: e.clientX, y: e.clientY, dx, dy, code: e.target.dataset.code };
    if (zoom > 1) svg.setPointerCapture(e.pointerId);
  };
  function showTip(code,e) {
    highlight(code);
    if (!code) return;
    const tip=el("tip"), box=svg.getBoundingClientRect();
    tip.textContent=nameOf(code);
    tip.hidden=false;
    const half=tip.offsetWidth/2+5;
    tip.style.left=clamp(e.clientX-box.left,half,box.width-half)+"px";
    tip.style.top=Math.max(34,e.clientY-box.top-16)+"px";
  }
  svg.onpointermove = e => {
    if (!e.isPrimary) return;
    if (finger) {
      const x = e.clientX - finger.x, y = e.clientY - finger.y;
      if (Math.hypot(x,y) > 8) finger.drag = true;
      if (zoom > 1 && finger.drag) {
        highlight();
        svg.classList.add("dragging");
        const scale = svg.getScreenCTM().a;
        dx = finger.dx + x/scale;
        dy = finger.dy + y/scale;
        transform();
      }
      return;
    }
    if (!easy || e.pointerType === "touch") return;
    const code = e.target.dataset.code;
    if (code!==selected) showTip(code,e);
  };
  svg.onpointerup = e => {
    if (!e.isPrimary) return;
    const tap = finger && !finger.drag && finger.code;
    finger = null;
    svg.classList.remove("dragging");
    if (tap && easy) showTip(tap,e);
  };
  svg.onpointercancel = svg.onpointerleave = e => {
    if (e.type==="pointerleave" && e.pointerType==="touch" && !finger) return;
    finger = null;
    svg.classList.remove("dragging");
    highlight();
  };
}
