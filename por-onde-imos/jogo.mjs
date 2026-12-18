import "./estilo.css";
import {
  attempt, calendar, challenges, check, codes, customGame, done, ended, errorCount,
  errorLimit, first, fresh, finishIfConnected, goal, last, marks, nameOf, shareText,
  shortest, solution, stepCount, week,
} from "./percursos.mjs";
import { center, paint, setupMap } from "./mapa.mjs";
import { stageAt } from "./etapas.mjs";
import { typeahead } from "./escrita.mjs";
import { fitBoard, setupViewport, updatePages } from "./ecra.mjs";

const el = id => document.getElementById(id);
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const count = (n, one, many) => n + " " + (n === 1 ? one : many);
const steps = n => count(n, "passo", "passos");
const sourceLink = ([label,url]) => {
  const link = document.createElement("a");
  link.textContent=label;
  link.href=url;
  link.target="_blank";
  link.rel="noopener noreferrer";
  return link;
};
const games = new Map();
const byId = new Map(challenges.map(g=>[g.id,g]));
const sequence = Array.from({length:Math.max(...week.map(w=>w.games.length))},(_,i)=>
  week.map(w=>w.games[i]).filter(Boolean)).flat();
let today = calendar(), day = today, game, base, state, best, answerPath, copyTimer;
let easy = false, pickedDay = today.weekday;
const guess = typeahead(el("guess"),()=>{ el("go").disabled=!guess.suggestion(); },true);
const customFields = Object.fromEntries(["from","to","avoid"].map(id=>[id,typeahead(el(id),previewCustom)]));

// The map is usable on its own. Only the Logaliza page attaches an account.
let service, player, remote = null, generation = 0, pending = false, failed = false;
let daily = false, ready = false, deviceDate = today.key;
const ranked = () => daily && !!player && remote?.status !== "training";
const counting = () => ranked() && remote?.status === "playing";
function dailyLocation() {
  const params=new URL(location.href).searchParams;
  return !params.get("rota") || (params.get("rota")===today.id && params.get("dia")===today.key);
}
function indicators() {
  const chip=el("myPoints");
  chip.hidden=!service;
  if (!service) return;
  const scored=ranked() && remote?.status==="finished";
  chip.classList.toggle("ranked",counting());
  chip.classList.toggle("scored",scored);
  chip.textContent=failed?"Sem ligaçom":pending?"A guardar…":scored?remote.points+" pontos":
    counting()?(today.preseason?"Pré-temporada":"Campeonato"):"Treino";
  chip.title="Ver o campeonato mensal";
  chip.setAttribute("aria-label",chip.textContent+" · Ver o campeonato mensal");
}
function lock(busy,problem=false) {
  pending=busy;
  failed=problem;
  el("answer").setAttribute("aria-busy", String(busy));
  el("answer").hidden=problem;
  el("retryBox").hidden=!problem;
  el("guess").setAttribute("aria-disabled",String(busy));
  el("go").disabled=busy || !guess.suggestion();
  el("easy").disabled=busy || problem;
  el("week").inert=busy;
  for (const id of ["prev","next","choose","standings"]) el(id).disabled=busy;
  indicators();
}
function interrupted() {
  lock(false,true);
  message("Nom pudemos confirmar a partida. Retoma para verificar o último passo.","error");
  drawView();
}
function setMap(on) {
  easy=on;
  el("easy").setAttribute("aria-checked",String(easy));
}
function syncState(data) {
  if (!data?.state || !Array.isArray(data.state.path) ||
    !["playing","training","finished"].includes(data.status)) throw Error("Invalid run");
  remote=data;
  state=data.state;
  if (data.status==="training") {
    const local=load(base);
    if (local.usedMap || local.previous?.usedMap) state=local;
    setMap(true);
  } else setMap(false);
  game=state.previous ? base.after : base;
  best=shortest(game,[first(game)]);
  renderHeading();
}
async function resume() {
  const token=++generation;
  for (const id of ["forfeit","detail"]) if (el(id).open) el(id).close();
  setMap(false);
  remote=null;
  daily=true;
  base=byId.get(today.id);
  day=today;
  game=base;
  state=fresh(base);
  best=shortest(game,[first(game)]);
  renderHeading();
  redraw();
  center();
  lock(true);
  message("A carregar a viagem de hoje…");
  try {
    const server=await service.today();
    if (token!==generation) return;
    const date=calendar(new Date(server.day+"T12:00:00Z"));
    if (date.id!==server.id || !byId.has(server.id)) throw Error("Calendar mismatch");
    today=day={...date,preseason:server.preseason};
    base=byId.get(today.id);
    const data=await service.play(player,day.key,base.id,"read",0,null,[]);
    if (token!==generation) return;
    syncState(data);
    lock(false);
    redraw();
    center();
  } catch {
    if (token===generation) interrupted();
  }
}
async function submit(command,code=null) {
  if (pending || failed || !counting()) return;
  const token=++generation;
  const here=last(state.path);
  const old=game;
  const result=code && check(game,state.path,code);
  if (result==="stay") return choose(code);
  const suffix=result==="ok" && !game.route ?
    shortest(game,[...state.path,code],!game.quick).slice(1) : [];
  lock(true);
  message("A guardar a jogada…");
  try {
    const data=await service.play(player,day.key,base.id,command,remote.version,code,suffix);
    if (token!==generation) return;
    if (command==="easy" && !data.conflict) {
      // Continue this exact route locally, separate from a catalogue replay.
      remote=data;
      state=data.state;
      setMap(true);
      save();
    }
    syncState(data);
    lock(false);
    if (data.conflict) redraw("Partida atualizada com a última jogada guardada.");
    else if (command==="easy") redraw("Modo fácil ativo. Agora jogas de treino.");
    else if (old!==game) nextLeg();
    else if (data.outcome && (data.outcome==="miss")!==(result!=="ok")) redraw("Partida atualizada.");
    else feedback(code,here,result);
  } catch {
    if (token===generation) interrupted();
  }
}
function enterPage() {
  const official=dailyLocation();
  if (player && official) return resume();
  openGame(gameFromLocation(),false,false,official);
}
function setPlayer(next) {
  if (ready && player===next) return;
  ++generation;
  player=next;
  remote=null;
  ready=next!==undefined;
  games.clear();
  setMap(false);
  for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
  el("board").hidden=!ready;
  el("loading").hidden=ready;
  if (ready) enterPage();
}

function drawView() {
  if (!game) return;
  fitBoard();
  paint(game,state,easy,answerPath);
  guess.position();
}

function toggleMap() {
  if (!easy && counting()) return el("forfeit").showModal();
  setMap(!easy);
  if (easy && !ended(game,state)) {
    state.usedMap = true;
    save();
  }
  if (state.path.length === 1 && !state.misses.length) welcome();
  drawView();
}

function welcome() {
  if (service && !player && daily && !easy) {
    message("Entra para competir ou escreve umha comarca para treinar.");
    return;
  }
  message(easy ? "Consulta os nomes no mapa e escreve a próxima comarca." :
    "Escreve para veres sugestons. Preme Enter ou Avançar.");
}

function gameFromLocation() {
  const id = new URL(location.href).searchParams.get("rota") || "";
  const parts = id.split("-");
  if (parts[0] === "livre" && parts.length === 4) {
    const custom = customGame(parts[1],parts[2],parts[3]);
    if (custom) return custom;
  }
  return byId.get(id) || byId.get(today.id);
}

function link(id,asDaily=false,dayKey=today.key,baseUrl=location.href) {
  const url = new URL(baseUrl);
  url.hash = "";
  url.search = "";
  url.searchParams.set("rota",id);
  if (asDaily) url.searchParams.set("dia",dayKey);
  return url.href;
}

function key(g,date) {
  const forfeit=daily && g.id===today.id && remote?.status==="training";
  const scope=player ? player+"."+(forfeit ? "easy." : "practice.") : "";
  return "logaliza.rotas.v1." + scope + date.key + "." + g.id;
}

function restore(g,saved) {
  if (!saved || !Array.isArray(saved.path) || saved.path[0] !== first(g) ||
      saved.path.length > codes.length || !saved.path.slice(1).every((code,i) =>
        check(g,saved.path.slice(0,i+1),code) === "ok") ||
      !Array.isArray(saved.misses) || !saved.misses.every(code=>codes.includes(code)) ||
      !Number.isSafeInteger(saved.errors) || saved.errors<0) return null;
  let { path, misses, tried, errors, usedMap } = saved;
  if (!Array.isArray(tried) || !tried.every(k=>misses.includes(k))) tried=[...misses];
  return finishIfConnected(g,{ path, misses, tried, errors, usedMap:!!usedMap });
}

function load(g) {
  const id=key(g,today);
  if (games.has(id)) return games.get(id);
  try {
    const saved=JSON.parse(sessionStorage.getItem(id));
    const previous=g.after && restore(g,saved?.previous);
    if (previous && done(g,previous.path)) {
      return { ...(restore(g.after,saved) || fresh(g.after,easy)), previous };
    }
    const current=restore(g,saved);
    if (g.after && current && done(g,current.path)) return { ...fresh(g.after,easy), previous:current };
    if (current) return current;
  } catch { /* O jogo funciona também sem armazenamento local. */ }
  return fresh(g,easy);
}

function save() {
  if (ranked()) return;
  const id=key(base,day);
  games.set(id,state);
  try { sessionStorage.setItem(id,JSON.stringify(state)); } catch {}
}

function message(text,type="") {
  el("message").textContent=text;
  el("message").className=type;
}

function showClip() {
  const clip=el("clip"), audio=game.audio;
  clip.pause();
  clip.removeAttribute("src");
  el("listening").hidden=!audio;
  el("audioInfo").replaceChildren();
  if (audio) {
    clip.src=audio.file;
    const license=sourceLink(["CC BY-SA "+audio.license,"https://creativecommons.org/licenses/by-sa/"+audio.license+"/"]);
    el("audioInfo").append(audio.description+" "+audio.credits+" ",sourceLink(audio.source)," · ",license);
  }
  clip.load();
}

function renderHeading() {
  const section=week[base.weekday];
  const isToday=base.id===day.id && (!service || daily);
  for (const button of el("week").children)
    button.setAttribute("aria-current",String(+button.dataset.day===base.weekday));
  const label=game.diary ? game.short : section?.name || "Rota livre";
  el("when").innerHTML=(isToday ? icon("day")+"<b>Hoje · "+day.label+"</b>" : "")+
    '<span title="'+label+'">'+label+'</span>';
  indicators();
  const title=el("title");
  title.className=game.title.length>49?"long":game.title.length>32?"medium":"";
  if (game.id==="ap9") title.innerHTML='Segue a <span class="road">'+icon("road")+'AP-9</span> <br>de norte a sul.';
  else if (game.id==="n541") title.innerHTML='De Pungim a Ponte Vedra pola <span class="road">'+icon("road")+'N-541</span>.';
  else title.textContent=game.title;
  showClip();
}

function showNote(path) {
  const note=el("note");
  const next=game.passages?.[path.length];
  if (next?.clue) {
    // Keep the entry visible on mistakes and restore it from the saved path.
    if (note.dataset.entry===next.date && note.textContent.endsWith(next.clue)) return;
    note.dataset.entry=next.date;
    note.setAttribute("aria-live","polite");
    const date=document.createElement("strong");
    date.textContent=next.date;
    note.replaceChildren(date," ",next.clue);
    note.hidden=false;
  } else {
    delete note.dataset.entry;
    note.removeAttribute("aria-live");
    note.textContent=game.note || "";
    note.hidden=!note.textContent;
  }
}

function openGame(g,navigate=true,repeat=false,asDaily=false) {
  ++generation;
  daily=asDaily;
  remote=null;
  lock(false);
  if (navigate) {
    const url=link(g.id,asDaily && !!service);
    if (location.href!==url) try { history.pushState(null,"",url); } catch {}
  }
  if (asDaily && player) return resume();
  if (el("detail").open) el("detail").close();
  day=today;
  base=g;
  state=load(g);
  if (repeat && ended(g.after || g,state)) state=fresh(g,easy);
  game=state.previous ? base.after : base;
  best=shortest(game,[first(game)]);
  clearTimeout(copyTimer);
  renderHeading();
  redraw();
  center();
  if (navigate) {
    window.scrollTo(0,0);
    el("title").focus({preventScroll:true});
  }
}

function cycle(delta) {
  const i=sequence.indexOf(base);
  openGame(sequence[((i<0 && delta<0 ? 0 : i)+delta+sequence.length)%sequence.length]);
}

function displayMarks() {
  const items=marks(game,state.path);
  const oneLeft=items.length>1 && items.filter(m=>!m.code).length===1;
  el("finds").hidden=!items.length;
  el("finds").replaceChildren(...items.map(({label,code,detail})=>{
    const item=document.createElement("li");
    if (code) {
      item.className="found";
      item.innerHTML=icon("ok");
      const place=document.createElement("span");
      place.textContent=" · "+detail;
      item.append(label,place);
      item.title=label+" · "+detail;
      item.setAttribute("aria-label",label+" em "+nameOf(code)+", "+detail);
    } else {
      item.textContent=(oneLeft ? "Falta " : "")+label;
      item.setAttribute("aria-label","Falta "+label);
    }
    return item;
  }));
}

function pendingStops() {
  // A própria meta pode dar o último crédito (por exemplo, Ourense).
  const missing=marks(game,[...state.path,goal(game)]).filter(m=>!m.code).map(m=>m.label);
  if (!missing.length) return "";
  return (missing.length===1 ? "Falta " : "Faltam ")+new Intl.ListFormat("pt").format(missing)+".";
}

function redraw(notice, tone) {
  const finished=ended(game,state);
  if (easy && !finished) state.usedMap=true;
  indicators();
  save();
  const {path}=state;
  answerPath=solution(game,state);
  const {moves,errors}=totals();
  const legend=el("legend");
  legend.textContent=finished ? "" : steps(moves)+" · Erros "+errors+"/"+errorLimit;
  legend.classList.toggle("last-chance",errors===errorLimit-1);
  showNote(path);
  el("active").hidden=finished;
  el("result").hidden=!finished;
  el("copyStatus").textContent="";
  el("manualCopy").hidden=true;
  el("manualCopy").value="";
  guess.set("");
  el("go").disabled=true;
  displayMarks();
  el("board").classList.toggle("finished",finished);
  el("board").classList.toggle("lost",!!answerPath);
  if (finished) {
    showResult();
    drawView();
    return;
  }
  el("journey").innerHTML=path.map(code=>"<span>"+nameOf(code)+"</span>").join(icon("right"));
  if (notice) message(notice,tone);
  else if (path.length===1) welcome();
  else if (game.stops && check(game,path,goal(game))==="pending") message(pendingStops());
  else {
    const stop=stageAt(game,path.length-1);
    message(stop ? nameOf(last(path))+" · "+stop+"." : "Acertaste! "+nameOf(last(path))+".","good");
  }
  drawView();
}

function choose(code) {
  const here=last(state.path);
  const result=attempt(game,state,code);
  if (game.after && done(game,state.path)) {
    state={...fresh(game.after,easy),previous:state};
    game=game.after;
    best=game.route;
    renderHeading();
    return nextLeg();
  }
  feedback(code,here,result);
}

function nextLeg() {
  redraw("Viagem de 1970 feita! Agora joga a de 1990.","good");
  el("title").focus({preventScroll:true});
}

function feedback(code,here,result) {
  if (result==="stay") {
    if (code===here) {
      message("Já estás em "+nameOf(here)+". Escreve outra comarca.");
      drawView();
    }
    return;
  }
  if (result==="ok") {
    const reward=marks(game,state.path).find(m=>m.code===code);
    redraw(reward && reward.label+" · "+reward.detail+". "+(pendingStops() || "Paragem feita!"),"good");
  } else {
    const name=nameOf(code);
    const why={
      blocked:name+" fica fora desta viagem. Tenta outra comarca.",
      crossing:game.id==="tambre" ? "Para ires de "+nameOf(here)+" a "+name+" terias de atravessar o Tambre."
        : "Esta ligaçom nom é um dos passos abertos sobre o Minho.",
      repeat:"Já passaste por "+name+". Escolhe outra comarca.",
      far:name+" e "+nameOf(here)+" nom som vizinhas neste percurso.",
      trap:"Por "+name+" ficarias sem saída para completar a viagem.",
      off:game.ring ? "Nom podes fechar a volta a "+nameOf(game.ring)+" por aí. Tenta outra vizinha."
        : name+" é vizinha, mas o traçado nom passa por aí agora.",
      pending:pendingStops(),
      entry:"Essa entrada nom passa polo Zebreiro.",
      twice:"Só podes cruzar o Minho umha vez.",
      province:"Essa escolha nom permite passar por umha comarca de cada província.",
      bearing:name+" nom fica mais a "+({x:"oeste",y:"norte",south:"sul"})[game.bearing]+" no mapa.",
      detour:"Esse passo alongaria a viagem. Procura outro caminho.",
    };
    const warning=errorCount(state)===errorLimit-1 ? " Mais um erro e a viagem acaba." : "";
    redraw((game.passages?.[state.path.length]?.mistakes?.[code] || why[result])+warning,"error");
  }
  if (ended(game,state)) el("victory").focus({preventScroll:true});
}

function totals() {
  const before=state.previous;
  const moves=stepCount(game,state.path)+(before ? stepCount(base,before.path) : 0);
  const errors=errorCount(state);
  return {
    moves,extra:Math.max(0,stepCount(game,state.path)-stepCount(game,best)),
    score:steps(moves)+" · "+count(errors,"erro","erros"),
    easy:!!(state.usedMap || before?.usedMap),errors,
  };
}

function showResult() {
  const {extra,score,errors}=totals();
  const path=answerPath || state.path;
  el("victory").textContent=answerPath ? "Limite de erros" : !extra && !errors ? "Viagem perfeita!" : "Chegaste à meta!";
  el("score").textContent=score;
  if (state.previous && !answerPath) {
    const legend=document.createElement("span");
    legend.className="comparison";
    legend.innerHTML='<span>1970 · '+steps(stepCount(base,state.previous.path))+'</span><span>1990 · '+steps(stepCount(game,state.path))+'</span>';
    el("score").append(legend);
  }
  el("learning").hidden=!game.fact;
  el("discovery").textContent=game.discovery || "";
  el("fact").textContent=game.fact || "";
  const refs=el("references");
  refs.replaceChildren();
  if (game.source) refs.append(sourceLink(game.source));
  if (game.more) {
    const label=document.createElement("button");
    label.textContent="Mais fontes";
    label.setAttribute("aria-haspopup","dialog");
    label.onclick=readDiscovery;
    refs.append(label,...game.more.map(ref=>{
      const link=sourceLink(ref);
      link.hidden=true;
      return link;
    }));
  }
  const advice=el("advice");
  if (answerPath) {
    const next=document.createElement("strong");
    next.textContent=nameOf(path[state.path.length]);
    const rest=document.createElement("span");
    rest.textContent=" → "+path.slice(state.path.length+1).map(nameOf).join(" → ");
    advice.replaceChildren(nameOf(last(state.path))+" → ",next,rest);
  } else advice.textContent=state.path.length===2 ? "A partida e a meta já som vizinhas. A chegada é automática."
    : extra ? "Podes encurtar o percurso em "+steps(extra)+"." : "";
  const details=el("tripDetails");
  details.replaceChildren();
  el("trip").querySelector("span").textContent=answerPath?"Ver soluçom":game.diary?"Diário de viagem":
    state.previous?"As tuas duas viagens":extra?"Comparar percursos":"O teu percurso";
  function trip(label,path,part=game) {
    if (label) {
      const heading=document.createElement("b");
      heading.textContent=label;
      details.append(heading);
    }
    if (!part || !stageAt(part,0)) {
      const text=document.createElement("p");
      text.textContent=path.map(nameOf).join(" → ");
      details.append(text);
      return;
    }
    const list=document.createElement("ol");
    list.className="stages";
    path.forEach((code,i)=>{
      const item=document.createElement("li");
      const region=document.createElement("strong");
      region.textContent=nameOf(code);
      item.append(region," · "+stageAt(part,i));
      list.append(item);
    });
    details.append(list);
  }
  if (answerPath) {
    trip("Um caminho até à meta",path.slice(state.path.length-1),null);
    const pending=marks(game,state.path);
    for (const [i,m] of marks(game,path).entries()) {
      if (pending[i].code) continue;
      const text=document.createElement("p");
      text.textContent="Faltava "+m.label+" · "+m.detail+" ("+nameOf(m.code)+")";
      details.append(text);
    }
  }
  if (state.previous) trip("1970",state.previous.path,base);
  if (game.diary) {
    const route=document.createElement("p");
    route.textContent=path.map(nameOf).join(" → ");
    const diary=document.createElement("ol");
    diary.className="diary";
    for (const {date,title,story,url} of game.diary) {
      const item=document.createElement("li");
      const day=document.createElement("strong");
      day.textContent=date;
      const heading=sourceLink([title,url]);
      const text=document.createElement("p");
      text.textContent=story;
      item.append(day,heading,text);
      diary.append(item);
    }
    const credit=document.createElement("p");
    credit.textContent="As datas correspondem a julho de 1927. As ligaçons abrem a reconstruçom de Afonso Mato para o Consello da Cultura Galega. A linha a pontos une as paragens documentadas.";
    if (!answerPath) details.append(route);
    details.append(diary,credit);
  } else if (answerPath && game.after) {
    trip("1970",path);
    trip("1990",game.after.route,game.after);
  } else if (!answerPath || state.previous || stageAt(game,0)) {
    trip(state.previous?"1990":answerPath?"Etapas":extra?"O teu percurso":"",path);
  }
  if (game.stops) for (const m of marks(game,state.path)) {
    if (!m.code) continue;
    const text=document.createElement("p");
    text.textContent=(answerPath ? "✓ " : "")+m.label+" · "+m.detail+" ("+nameOf(m.code)+")";
    details.append(text);
  }
  if (best.length<path.length) trip("Um caminho mais curto",best);
}

function openDetail(id,title) {
  const dialog=el("detail");
  for (const section of dialog.children) {
    if (section.id) section.hidden=section.id!==id;
  }
  el("detailTitle").textContent=title;
  dialog.showModal();
  dialog.scrollTop=0;
}

function readDiscovery() {
  const fact=document.createElement("p");
  fact.textContent=game.fact;
  const links=Array.from(el("references").querySelectorAll("a"),source=>{
    const link=source.cloneNode(true);
    link.hidden=false;
    return link;
  });
  el("reading").replaceChildren(fact,...links);
  openDetail("reading",game.discovery);
}
async function share(copyOnly = false) {
  if (!ended(game,state)) return;
  const url = link(base.id,daily && !!service,day.key,"https://logaliza.vercel.app/desafio/");
  const payload = shareText(base, service && !daily ? {...day,id:null} : day, url, {
    victory: el("victory").textContent,
    lost: !!answerPath,
    score: totals().score+(ranked() && remote?.points!=null ? " · "+remote.points+" pontos" : ""),
    easy: totals().easy,
  });
  el("manualCopy").hidden = true;
  clearTimeout(copyTimer);
  if (!copyOnly && navigator.share) {
    try {
      await navigator.share({ title: document.title, text: payload });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(payload);
    el("copyStatus").textContent = "Resultado copiado!";
    copyTimer = setTimeout(() => { el("copyStatus").textContent = ""; },3400);
  } catch {
    el("manualCopy").value = payload;
    openDetail("manualCopy","Seleciona e copia o texto");
    el("manualCopy").select();
  }
}

function showCategory(index) {
  pickedDay=index;
  const section=week[index];
  for (const btn of el("categories").children) btn.setAttribute("aria-pressed",String(+btn.dataset.day===index));
  el("groupName").innerHTML=icon(section.symbol)+"<span>"+section.name+"</span><small>"+section.games.length+"</small>";
  el("games").innerHTML=section.games.map(g=>{
    const saved=daily && g.id===base.id && ranked() && remote ? state : load(g);
    const complete=done(g.after || g,saved.path);
    const lost=!complete && ended(g.after || g,saved);
    const started=saved.path.length>1 || saved.previous || saved.errors;
    return '<button class="game'+(complete?' completed':'')+'" data-id="'+g.id+'"'+
      (base.id===g.id ? ' aria-current="true"':'')+'>'+icon(g.symbol || section.symbol)+'<span>'+g.short+
      (g.id===today.id?' <b>HOJE</b>':'')+'<small>'+nameOf(first(g))+' → '+nameOf(goal(g))+
      (complete?' · Feito · Jogar de novo':lost?' · Jogar de novo':started?' · Continuar':'')+'</small></span>'+icon(complete?'ok':'right')+'</button>';
  }).join("");
  el("games").scrollTop=0;
  updatePages();
}

function picker(index=base.weekday ?? pickedDay) {
  el("clip").pause();
  el("catalogIntro").textContent=challenges.length+" viagens. Durante os testes, joga quantas quiseres.";
  el("todayName").textContent=byId.get(today.id).short;
  el("categories").innerHTML=week.map(({day,name,symbol},index)=>
    '<button data-day="'+index+'" aria-label="'+day+' · '+name+'" aria-controls="games">'+icon(symbol)+
    '<span><b>'+day+'</b><small>'+name+'</small></span><strong aria-hidden="true">'+day.slice(0,3)+'</strong></button>').join("");
  showCategory(index);
  el("picker").showModal();
  el("picker").scrollTop=0;
  updatePages();
}

function readCustom() {
  const values=Object.values(customFields).map(field=>field.value());
  if (el("avoid").value.trim() && !values[2]) return null;
  return customGame(...values);
}

function previewCustom() {
  const g=readCustom();
  el("begin").disabled=!g;
  const moves=g && stepCount(g,shortest(g,[g.start]));
  el("customInfo").textContent=!g ? "Escreve comarcas diferentes que permitam chegar à meta."
    : moves===0 ? "Já som vizinhas. A chegada será automática."
    : "Podes chegar em "+steps(moves)+".";
}

function openEditor() {
  el("picker").close();
  customFields.from.set(first(base));
  customFields.to.set(goal(base));
  customFields.avoid.set(!byId.has(base.id) ? base.blocked?.[0] : "");
  previewCustom();
  el("editor").showModal();
}

el("custom").onsubmit=e=>{
  e.preventDefault();
  const g=readCustom();
  if (g) { el("editor").close(); openGame(g,true,true); }
};
el("prev").onclick=()=>cycle(-1);
el("next").onclick=()=>cycle(1);
el("choose").onclick=el("advance").onclick=()=>picker();
// Abrir um dia consulta a categoria sem interromper a viagem em curso.
el("week").innerHTML=week.map(({day,name,symbol},index)=>
  '<button data-day="'+index+'" title="'+name+'" aria-label="'+day+' · '+name+
  '" aria-haspopup="dialog" aria-controls="picker">'+icon(symbol)+day.slice(0,3)+'</button>').join("");
el("week").onclick=e=>{
  const item=e.target.closest("button");
  if (item && !pending) picker(+item.dataset.day);
};
function help(sources) {
  el("clip").pause();
  el("mapsInfo").open=sources;
  el("instructions").showModal();
  if (sources) el("mapsInfo").scrollIntoView({block:"start"});
  else el("instructions").scrollTop=0;
}
el("help").onclick=()=>help(false);
el("credits").onclick=()=>help(true);
el("categories").onclick=e=>{
  const btn=e.target.closest("button");
  if (btn) showCategory(+btn.dataset.day);
};
el("daily").onclick=()=>{
  el("picker").close();
  openGame(byId.get(today.id),true,false,true);
};
el("games").onclick=e=>{
  const button=e.target.closest("button");
  if (button) { el("picker").close(); openGame(byId.get(button.dataset.id),true,true); }
};
el("create").onclick=openEditor;
document.querySelectorAll(".close").forEach(button=>button.onclick=()=>button.closest("dialog").close());
document.querySelectorAll("dialog").forEach(d=>d.onclick=e=>{
  if (e.target!==d) return;
  const rect=d.getBoundingClientRect();
  if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) d.close();
});
el("editor").addEventListener("close",()=>Object.values(customFields).forEach(field=>field.close()));
el("share").onclick=()=>share(false);
el("copy").onclick=()=>share(true);
el("read").onclick=readDiscovery;
el("trip").onclick=()=>openDetail("tripDetails",el("trip").textContent);
el("audioCredits").onclick=()=>openDetail("audioInfo","Descriçom e créditos");
el("dismiss").onclick=()=>el("guess").blur();
// Evita que o teclado se recolha entre o toque e o envio da resposta.
el("go").onmousedown=e=>{ if (document.activeElement===el("guess")) e.preventDefault(); };
el("guess").addEventListener("beforeinput",e=>{ if (pending) e.preventDefault(); });
el("answer").onsubmit=e=>{
  e.preventDefault();
  const code=guess.suggestion();
  if (pending || failed || !code || ended(game,state)) return;
  const stage=game;
  guess.set("");
  el("go").disabled=true;
  if (counting()) { submit("pick",code); return; }
  choose(code);
  if (stage===game && !ended(game,state)) el("guess").focus({preventScroll:true});
};
el("easy").onclick=toggleMap;
el("train").onclick=()=>{ el("forfeit").close(); submit("easy"); };
el("retry").onclick=resume;
el("practice").onclick=()=>openGame(byId.get(today.id),true,true);
setupMap();
window.addEventListener("popstate",()=>{ if (ready) enterPage(); });
function refreshDay() {
  const next=calendar();
  if (!ready || next.key===deviceDate) return;
  deviceDate=next.key;
  today=next;
  if (daily && player) {
    history.replaceState(null,"",location.pathname);
    if (el("picker").open) el("picker").close();
    return resume();
  }
  // Umha viagem começada conserva a data e o resultado originais.
  if (!location.search && !state.previous && (!state.errors && state.path.length===1 || ended(game,state))) {
    enterPage();
  }
  if (el("picker").open) picker();
}
window.addEventListener("pageshow",refreshDay);
document.addEventListener("visibilitychange",()=>{ if (!document.hidden) refreshDay(); });
setInterval(refreshDay,60000);
for (const ref of [
  byId.get("n541").source, byId.get("monforte").source, byId.get("bacia").source,
  ["Concelhos · Instituto de Estudos do Território","https://ideg.xunta.gal/servizos/rest/services/EGU/LimitesAdministrativos_EGU/MapServer/1"],
  ["Rede Natura 2000 · MITECO","https://www.miteco.gob.es/es/biodiversidad/temas/espacios-protegidos/red-natura-2000.html"],
]) {
  const item=document.createElement("li");
  item.append(sourceLink(ref));
  el("sources").append(item);
}
export function start(api) {
  service=api;
  setupViewport(drawView);
  if (service) {
    for (const id of ["account","standings","champInfo"]) el(id).hidden=false;
  } else setPlayer(null);
  return setPlayer;
}
