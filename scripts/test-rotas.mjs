import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { atlas } from "../por-onde-imos/atlas.mjs";
import {
  attempt, challenges, codes, first, goal, done, check, shortest, customGame, shareText, calendar,
  ended, errorCount, errorLimit, finishIfConnected, solution, stepCount, marks, neighbors, nameOf, week,
} from "../por-onde-imos/percursos.mjs";
import { areaStyle, avoided, onAtlas, reached, revealed, trace } from "../por-onde-imos/paisagem.mjs";
import { cando, sections, tambre, towns } from "../por-onde-imos/geografia.mjs";

import {exact, matches} from "../por-onde-imos/escrita.mjs";
import {tracks} from "../por-onde-imos/tracados.mjs";
const find=id=>challenges.find(g=>g.id===id);
const parts=challenges.flatMap(g=>g.after?[g,g.after]:[g]);

function follow(game, path) {
  assert.equal(first(game), path[0]);
  for (let i=1; i<path.length; i++) {
    const past = path.slice(0,i);
    assert.equal(check(game,past,path[i]),"ok", game.id+" · "+past+" → "+path[i]);
    assert.ok(codes.includes(path[i]));
  }
  assert.ok(done(game,path));
  assert.equal(check(game,path,first(game)),"stay");
  const s = fresh(game);
  for (const k of path.slice(1,-1)) {
    assert.equal(done(game,s.path),false);
    assert.equal(attempt(game,s,k),"ok");
  }
  assert.deepEqual(s.path,path);
  assert.equal(attempt(game,s,goal(game)),"stay");
  assert.equal(stepCount(game,s.path),path.length-2);
  assert.equal(s.errors,0);
}

test("O atlas usa as 51 comarcas da Logaliza e fronteiras recíprocas", async () => {
  assert.deepEqual(Object.keys(towns).sort(),[...codes].sort());
  const data = await readFile(new URL("../src/domain/comarcas.name.co.ts", import.meta.url), "utf8");
  const names = Object.fromEntries([...data.matchAll(/(\w{3}): \{ nomeI18n: "([^"]+)"/g)].map(([,k,v])=>[k,v]));
  assert.equal(codes.length,51);
  assert.deepEqual(Object.fromEntries(codes.map(k=>[k,atlas[k].name])),names);
  for (const k of codes) {
    assert.ok(atlas[k].d.startsWith("M"));
    assert.ok(!atlas[k].near.includes(k));
    for (const other of atlas[k].near) assert.ok(atlas[other].near.includes(k));
  }
});

test("Os 76 desafios e as duas viagens de Rande admitem um percurso completo", () => {
  assert.equal(challenges.length,76);
  assert.equal(week.length,7);
  assert.equal(new Set(parts.map(g=>g.id)).size,parts.length);
  for (const g of parts) {
    assert.equal(fresh(g).path.length,1,g.id);
    const path = shortest(g,[first(g)]);
    follow(g,path);
  }
});

test("Pelerinaxes reúne oito jornadas em sete comarcas e cinco respostas", async () => {
  const game=find("pelerinaxes");
  const route=["OUR","CHA","ULH","LUG","TCH","EUM","ORT"];
  follow(game,route);
  assert.deepEqual(game.route,route);
  const {municipalitiesByComarcaCode:towns}=await import("../src/domain/comarcaMunicipalities.ts");
  for (const [region,places] of Object.entries({
    OUR:["Ourense"],CHA:["Carvalhedo","Chantada"],ULH:["Monterroso","Palas de Rei"],
    LUG:["Lugo","Rábade"],TCH:["Vilalba"],EUM:["Pontes"],ORT:["Ortigueira","Cedeira"],
  })) for (const name of places) assert.ok(towns[region].includes(name),name);
  assert.equal(game.diary.length,8);
  assert.equal(new Set(game.diary.map(d=>d.url)).size,8);
  game.diary.forEach(({date,url},i)=>{
    assert.equal(date,(4+i)+" de julho");
    assert.equal(new URL(url).hostname,"consellodacultura.gal");
  });
  const state=fresh(game);
  assert.deepEqual(revealed(game,state.path),[]);
  for (const [i,k] of route.slice(1,-1).entries()) {
    const clue=game.passages[state.path.length].clue;
    assert.ok(clue && !clue.includes(nameOf(k)));
    const before=revealed(game,state.path);
    const wrong=structuredClone(state);
    assert.notEqual(attempt(game,wrong,"VIA"),"ok");
    assert.equal(game.passages[wrong.path.length].clue,clue);
    assert.deepEqual(revealed(game,wrong.path),before);
    assert.equal(attempt(game,state,k),"ok");
    const legs=revealed(game,state.path);
    assert.equal(legs.length,i===4 ? 6 : i+1);
    for (let j=1; j<legs.length;j++) assert.deepEqual(legs[j-1].at(-1),legs[j][0]);
  }
  assert.equal(stepCount(game,state.path),5);
  assert.ok(done(game,state.path));
  assert.match(shareText(game,calendar(new Date("2027-07-08T12:00Z")),"url",{victory:"Feito",score:"5 passos"}),/Pelerinaxes.*Ben-Cho-Shey/);
});

test("Pelerinaxes estreia a 31 de dezembro e volta na quinta-feira do centenário",()=>{
  for (const [when,expected] of [
    ["2026-12-17","rande"],["2026-12-24","castelao"],["2026-12-31","pelerinaxes"],
    ["2027-01-07","pambre"],["2027-07-08","pelerinaxes"],
  ]) assert.equal(calendar(new Date(when+"T12:00Z")).id,expected);
});

test("A AP-9 conta Méis e permite cruzar a ponte de Rande, reservada às rotas que a usam", () => {
  const ap=find("ap9");
  follow(ap, "TRA EUM MAS COR ORD COM CAL PON SAL PON MOR VIG BAM".split(" "));
  assert.equal(check(ap,["TRA"],"ORT"),"off");
  assert.equal(check(ap,["TRA"],"BAM"),"far");
  assert.equal(check(ap,ap.route.slice(0,8),"MOR"),"off");
  assert.equal(check(customGame("MOR","VIG"),["MOR"],"VIG"),"far");
});

test("O Cando impede atalhos mas admite desvios mais longos", () => {
  const g = find("cando");
  assert.deepEqual(new Set(g.blocked), new Set(["TMO","TAV","CAR"]));
  assert.equal(shortest(g, ["CND"]).length-1,5);
  for (const code of g.blocked) assert.equal(check(g,["CND"],code),"blocked");
  assert.equal(check(g,["CND","VIG"],"CND"),"repeat");
  assert.equal(check(g,["CND","VIG","PON"],"MOR"),"trap");
  follow(g,"CND VIG PON SAL CAL COM ORD".split(" "));
  follow(g,"CND PAR RIB OUR CHA DEC ARC ORD".split(" "));
});

test("O Minho segue a margem direita até Meira", () => {
  const g = find("minho");
  follow(g, "BAM CND PAR RIB OUR CHA LUG TCH".split(" "));
  assert.equal(check(g,["BAM"],"VIG"),"off");
  assert.equal(check(g,["BAM","CND","PAR"],"CEL"),"off");
});

test("As rotas livres rejeitam códigos estranhos, partidas impossíveis e metas fechadas", () => {
  assert.equal(customGame("toString","LUG"),null);
  assert.equal(customGame("ORD","ORD"),null);
  assert.equal(customGame("VIG","ORD","VIG"),null);
  assert.equal(customGame("VIG","ORD","ORD"),null);
  assert.equal(customGame("MOR","ORD","PON"),null);
  assert.equal(customGame("VIG","ORD","XXX"),null);
  const r = customGame("MAR","SEA","LUG");
  assert.ok(!shortest(r,["MAR"]).includes("LUG"));
  follow(r,shortest(r,["MAR"]));
});

test("Todas as 2550 parelhas distintas se podem jogar de princípio a fim", () => {
  for (const start of codes) for (const end of codes) {
    if (start === end) continue;
    const g = customGame(start,end,"");
    assert.equal(goal(g),end);
    follow(g,shortest(g,[start]));
  }
});

test("O dia muda à meia-noite na Galiza, também no horário de verám", () => {
  const at = iso => calendar(new Date(iso));
  assert.equal(at("2026-12-13T22:59:59Z").weekday,6);
  assert.equal(at("2026-12-13T23:00:00Z").id,"volta-lug");
  assert.equal(at("2026-07-14T21:59:59Z").label,"14/07");
  assert.equal(at("2026-07-14T22:00:00Z").label,"15/07");
});

function fresh(g) {
  return finishIfConnected(g,{ path: [first(g)], misses: [], tried: [], errors: 0 });
}

test("A partida e a meta aparecem desde o início", () => {
  for (const g of challenges) {
    const s = fresh(g);
    const ends = [first(g),goal(g)];
    assert.equal(areaStyle(g,s,first(g)),"origin");
    assert.equal(areaStyle(g,s,goal(g)),"destination");
    assert.deepEqual(codes.filter(k=>areaStyle(g,s,k)),[...ends].sort());
    assert.deepEqual(revealed(g,s.path),[]);
    assert.equal(avoided(g,s.path),null);
    const next=shortest(g,s.path)[1];
    assert.equal(areaStyle(g,s,next),"");
    assert.equal(attempt(g,s,next),"ok");
    assert.deepEqual(codes.filter(k=>areaStyle(g,s,k)),[...ends,next].sort());
    assert.equal(areaStyle(g,s,next),"visited");
  }
});

test("As rotas livres entre vizinhas acabam ao abrir, sem pedir a meta", () => {
  const g=customGame("CND","VIG"), s=fresh(g);
  assert.equal(areaStyle(g,s,"CND"),"origin");
  assert.ok(done(g,s.path));
  assert.equal(stepCount(g,s.path),0);
  assert.equal(areaStyle(g,s,"VIG"),"visited");
});

test("Ao retomar a penúltima comarca, a meta só se acrescenta umha vez", () => {
  const g=find("ap9"), s=fresh(g);
  s.path=g.route.slice(0,-1);
  s.misses=[goal(g)];
  s.errors=1;
  finishIfConnected(g,s);
  finishIfConnected(g,s);
  assert.deepEqual(s.path,g.route);
  assert.equal(stepCount(g,s.path),11);
  assert.equal(s.errors,1);
  assert.deepEqual(s.misses,[]);
  assert.equal(areaStyle(g,s,goal(g)),"visited");
  assert.deepEqual(revealed(g,s.path).at(-1).at(-1),onAtlas(sections.ap9.at(-1).at(-1)));
});

test("Ser vizinha nom basta se o desafio exige um desvio", () => {
  const g=challenges.find(g=>g.id==="tambre"), s=fresh(g);
  assert.equal(attempt(g,s,"ORD"),"ok");
  assert.ok(atlas.ORD.near.includes(goal(g)));
  assert.equal(done(g,s.path),false);
  assert.equal(avoided(g,s.path),null);
  assert.equal(attempt(g,s,"COM"),"crossing");
  for(const k of ["MAS","TCH","TME","ARC"]) assert.equal(attempt(g,s,k),"ok");
  assert.ok(done(g,s.path));
  assert.equal(stepCount(g,s.path),5);
  assert.equal(s.errors,1);
});

test("Um erro fica vermelho até ao acerto e nom avança nem revela o traçado", () => {
  const g=find("ap9"), s=fresh(g);
  assert.equal(attempt(g,s,"COR"),"far");
  assert.equal(attempt(g,s,"COR"),"far");
  assert.equal(s.errors,1);
  assert.equal(areaStyle(g,s,"COR"),"err");
  assert.deepEqual(revealed(g,s.path),[]);
  assert.equal(attempt(g,s,"EUM"),"ok");
  const part=revealed(g,s.path);
  assert.equal(areaStyle(g,s,"COR"),"err");
  assert.equal(attempt(g,s,"ORT"),"off");
  assert.deepEqual(revealed(g,s.path),part);
  for (const k of ["MAS","COR"]) assert.equal(attempt(g,s,k),"ok");
  assert.equal(areaStyle(g,s,"COR"),"visited");
  assert.equal(areaStyle(g,s,"ORT"),"err");
  assert.equal(s.errors,2);
  assert.equal(revealed(g,s.path).length,3);
});

test("As etapas cartográficas som contíguas e o traçado cresce só com os acertos", () => {
  for (const g of challenges.filter(trace)) {
    const parts = trace(g);
    assert.equal(parts.length, g.route.length);
    for (let n=1; n<=parts.length; n++) {
      const now = revealed(g,g.route.slice(0,n));
      assert.equal(now.length,n-1);
      assert.ok(parts[n-1].length>=2);
      if (n>1) {
        assert.deepEqual(parts[n-1][0],parts[n-2].at(-1));
        assert.deepEqual(now[0][0],onAtlas(parts[0][0]));
        assert.deepEqual(now.at(-1).at(-1),onAtlas(parts[n-1].at(-1)));
      }
    }
  }
});

test("Umha comarca fechada conta como erro. A serra do Cando só aparece na meta", () => {
  const g = find("cando"), s=fresh(g);
  assert.equal(attempt(g,s,"TMO"),"blocked");
  assert.equal(areaStyle(g,s,"TMO"),"err");
  assert.equal(s.errors,1);
  for (const k of "PAR RIB OUR CHA DEC ARC".split(" ")) {
    assert.equal(avoided(g,s.path),null);
    assert.equal(attempt(g,s,k),"ok");
  }
  assert.deepEqual(avoided(g,s.path).polygon,cando.map(onAtlas));
  assert.equal(areaStyle(g,s,"TMO"),"err");
  assert.equal(areaStyle(g,s,"TAV"),"");
});

test("O Tambre impede cruzar entre margens e só se vê ao chegar a Compostela", () => {
  const g = challenges.find(g=>g.id==="tambre"), s=fresh(g);
  for (const [a,b] of g.crossings) {
    assert.ok(atlas[a].near.includes(b));
    assert.equal(check(g,[a],b),"crossing");
    if (b!==goal(g)) assert.equal(check(g,[b],a),"crossing");
  }
  const route=shortest(g,s.path);
  follow(g, route);
  assert.deepEqual(route,["COR","MAS","TCH","TME","ARC","COM"]);
  attempt(g,s,"MAS");
  assert.equal(attempt(g,s,"ARC"),"crossing");
  for (const k of route.slice(2,-1)) {
    assert.equal(avoided(g,s.path),null);
    assert.equal(attempt(g,s,k),"ok");
  }
  assert.deepEqual(avoided(g,s.path).river,tambre.map(onAtlas));
  assert.equal(areaStyle(g,s,"ARC"),"visited");
});

test("Só se partilha um resultado final, com o enunciado, a data e a ligaçom fixa", () => {
  const g=find("cando"), day=calendar(new Date("2027-01-12T08:00:00Z"));
  const link="https://logaliza.vercel.app/desafio/?rota=cando";
  assert.equal(shareText(g,day,link),"");
  const score={victory:"Chegaste à meta!",score:"6 passos · 1 erro",easy:true};
  const result=shareText(g,day,link,score);
  assert.match(result,/Desafio · LoGaliZa/);
  assert.match(result,/Desafio do dia · 12\/01/);
  assert.ok(result.includes(g.title) && result.includes(g.short));
  assert.ok(result.endsWith(link));
  assert.doesNotMatch(result,/Vigo|pista|recuo/i);
  assert.match(result,/Modo fácil/);
  assert.match(result,/6 passos · 1 erro/);
  assert.doesNotMatch(shareText(g,{id:"minho"},link,score),/Desafio do dia/);
});

test("Os controlos de partilha pertencem só ao resultado e a partida nom tem ajudas nem reinício", async () => {
  const html = await readFile(new URL("../desafio/index.html",import.meta.url), "utf8");
  assert.doesNotMatch(html, /(?:id|class)="(?:ends|progress|rule|rules|hint|undo|restart|reset|confirm)"/);
  assert.doesNotMatch(html,/<select|<datalist/);
  assert.equal((html.match(/role="listbox"/g)||[]).length,4);
  const panel = html.slice(html.indexOf('<div id="result"'),html.indexOf("</main>"));
  for (const id of ["share","copy"]) {
    assert.equal(html.split('id="'+id+'"').length,2);
    assert.ok(panel.includes('id="'+id+'"'));
  }
  assert.match(panel,/^<div id="result"[^>]+hidden>/);
});

test("A categoria é fixa nos sete dias. Cada pool esgota-se antes de repetir",()=>{
  for (const [weekday,{games}] of week.entries()) {
    const ids=new Set();
    for(let i=0;i<games.length*2;i++){
      const instant=new Date(Date.UTC(2026,11,14+weekday+i*7,12));
      const {id,weekday:d}=calendar(instant);
      assert.equal(d,weekday);
      assert.equal(id,games[i%games.length].id);
      assert.equal(find(id).weekday,weekday);
      if (i<games.length) assert.ok(!ids.has(id));
      ids.add(id);
    }
    assert.equal(ids.size,games.length);
  }
  for (let d=-750;d<=750;d++) {
    const date=new Date(Date.UTC(2026,11,14+d,12));
    const {id,weekday}=calendar(date);
    assert.equal(find(id).weekday,(date.getUTCDay()+6)%7);
    if(!weekday) assert.ok(find(id).ring);
  }
});

test("As voltas abrangem as 22 comarcas rodeadas por um anel completo",()=>{
  assert.equal(week[0].games.length,22);
  for (const g of week[0].games) {
    assert.deepEqual([...g.route].sort(),[...atlas[g.ring].near].sort(),g.id);
    assert.equal(g.route.length,new Set(g.route).size);
    assert.ok(atlas[goal(g)].near.includes(first(g)));
    const state=fresh(g);
    assert.notEqual(check(g,state.path,goal(g)),"ok");
    assert.notEqual(check(g,state.path,g.ring),"ok");
    assert.equal(areaStyle(g,{...state,path:g.route},g.ring),"core");
    for (let i=1;i<g.route.length;i++) {
      const prefix=g.route.slice(0,i);
      assert.equal(areaStyle(g,{...state,path:prefix},g.ring),"");
      assert.deepEqual(codes.filter(code=>check(g,prefix,code)==="ok"),[g.route[i]]);
    }
  }
});

test("Os desafios tenhem descobertas, fontes, códigos e requisitos válidos",()=>{
  for (const g of parts) {
    assert.match(g.id,/^[a-z0-9-]+$/);
    for(const text of [g.short,g.title,g.discovery,g.fact,...g.source]) assert.ok(text && !/undefined|[<>]/.test(text),g.id);
    for(const [label,url] of [g.source,...g.more||[]]) {
      assert.ok(label.length>3);
      assert.equal(new URL(url).protocol,"https:",g.id);
    }
    assert.ok(g.fact.length>95,g.id);
    for (const k of [...g.blocked||[],...g.only||[],...g.route||[]]) assert.ok(codes.includes(k),g.id+" "+k);
    const all=(g.stops||[]).flatMap(stop=>Object.keys(stop.places||{}));
    assert.deepEqual([...new Set(all)],all,g.id);
    assert.ok(all.every(k=>codes.includes(k)));
    assert.ok(marks(g,shortest(g,[first(g)])).every(m=>m.code && m.detail),g.id);
  }
  assert.equal(new Set(parts.map(g=>g.fact)).size,challenges.length);
  for (const k of [...Object.keys(tracks),...Object.keys(sections)]) assert.ok(find(k)?.route,k);
});

test("Tem de se escrever. Todas as 51 comarcas se encontram, mesmo sem acentos",()=>{
  assert.deepEqual(matches("  "),[]);
  assert.deepEqual(matches("..."),[]);
  assert.deepEqual(matches("xyz"),[]);
  for (const k of codes) {
    const text=nameOf(k);
    assert.equal(exact(text),k);
    assert.equal(matches(text)[0],k);
    assert.equal(exact(text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase()),k);
    assert.ok(matches(text.slice(1,4)).includes(k),k);
  }
  for(const [s,k] of Object.entries({
    "A Coruña":"COR","deza":"DEC","Morrazo":"MOR","O Carballiño":"CAR","Mariña":"MAR",
    "As Mariñas":"MAS","A Ulloa":"ULH","Eo Navia":"TNA","Bierzo":"BEZ","TerraCha":"TCH","Arzúa":"ARC",
  })) { assert.equal(matches(s)[0],k,s);assert.equal(exact(s),k,s); }
  assert.ok(matches("terra").length>=7);
  assert.equal(exact("Vigo99"),"");
  assert.equal(exact("Ferrol"),"");
});

test("A obrigaçom de fazer paragens prevalece sobre a chegada automática",()=>{
  const g=find("sobrado");
  const s=fresh(g);
  assert.equal(attempt(g,s,"ORD"),"ok");
  assert.equal(attempt(g,s,"MAS"),"ok");
  assert.equal(attempt(g,s,"EUM"),"ok");
  assert.equal(attempt(g,s,"MAR"),"pending");
  assert.equal(done(g,s.path),false);
  assert.equal(attempt(g,s,"TCH"),"ok");
  assert.equal(attempt(g,s,"TME"),"ok");
  assert.ok(marks(g,s.path).every(m=>m.code));
  assert.equal(attempt(g,s,"LUG"),"ok");
  assert.equal(attempt(g,s,"BUR"),"ok");
  assert.ok(done(g,s.path));
});

test("Nos castros e na terra de Castelao, um ramo sem saída é detetado antes de entrar",()=>{
  assert.equal(check(find("castelao"),["COS"],"ORD"),"trap");
  const g=find("castros");
  const prefix="MAR BUR VDI ANC BEZ VDO COU TCA".split(" ");
  const suffix=shortest(g,prefix);
  if(suffix) follow(g,[...prefix.slice(0,-1),...suffix]);
  assert.equal(shortest(find("castelao"),["COS","COM"]),null);
  assert.equal(shortest(find("castelao"),["COS","BER"]),null);
});

test("O rio só aparece ao passar por umha travessia válida. Atravessar duas vezes nom vale",()=>{
  const g=find("passo");
  for (const list of ["ARC DEC CHA TLE COU","ARC TME LUG SAR COU"]) {
    const path=list.split(" ");
    follow(g,path);
    for(let i=1;i<=path.length;i++){
      const prefix=path.slice(0,i);
      const mark=marks(g,prefix)[0];
      assert.equal(!!reached(g,prefix)?.river,!!mark.code);
    }
  }
  assert.equal(check(g,["ARC","TME","LUG","SAR","TLE"],"CHA"),"twice");
  assert.equal(reached(find("bacia"),["LUG"]),null);
  assert.ok(reached(find("bacia"),["LUG","CHA","OUR"]).basin.length>100);
  assert.equal(avoided(find("ancares"),["LUG","BUR"]),null);
  assert.ok(avoided(find("ancares"),["LUG","BUR","VDI","BEZ"]).polygon.length>10);
});

test("Rande tem duas épocas. Só a segunda utiliza a ponte",()=>{
  const g=find("rande");
  assert.equal(check(g,["MOR"],"VIG"),"far");
  follow(g,["MOR","PON","VIG","BAM"]);
  assert.equal(check(g.after,["MOR"],"PON"),"off");
  follow(g.after,["MOR","VIG","BAM"]);
  assert.equal(reached(g,g.route),null);
  assert.ok(reached(g.after,g.after.route).road);
});

test("Ao quarto erro a viagem termina, sem somar passos da soluçom",()=>{
  assert.equal(errorLimit,4);
  for (const g of [...parts,customGame("COR","BEZ","TCH")]) {
    const s=fresh(g);
    const guesses=codes.filter(k=>!["ok","stay"].includes(check(g,s.path,k))).slice(0,4);
    for (const [i,k] of guesses.entries()) {
      assert.equal(ended(g,s),false,g.id);
      assert.equal(solution(g,s),null);
      attempt(g,s,k);
      attempt(g,s,k);
      assert.equal(errorCount(s),i+1,g.id);
    }
    assert.ok(ended(g,s),g.id);
    assert.equal(done(g,s.path),false);
    const before=structuredClone(s);
    const answer=solution(g,s);
    follow(g,answer);
    assert.equal(attempt(g,s,answer[1]),"stay");
    assert.deepEqual(s,before);
    assert.equal(stepCount(g,s.path),0);
  }
});

test("No Courel falta o Sam Simom. A soluçom passa pola Terra Chá sem repetir comarcas",()=>{
  const game=find("queijos"), s=fresh(game);
  for (const k of ["ORD","ARC","DEC","CHA","TLE","COU"]) assert.equal(attempt(game,s,k),"ok");
  assert.equal(check(game,s.path,"BEZ"),"pending");
  assert.deepEqual(marks(game,s.path).map(m=>m.code),[undefined,"COU"]);
  for (const k of ["BEZ","BEZ","ULH","EUM","VIG"]) attempt(game,s,k);
  assert.equal(errorCount(s),4);
  const answer=solution(game,s);
  assert.deepEqual(answer.slice(0,s.path.length),s.path);
  assert.deepEqual(marks(game,answer).map(m=>m.code),["TCH","COU"]);
  assert.equal(stepCount(game,s.path),6);
  assert.equal(new Set(answer).size,answer.length);
  follow(game,answer);
  const won=fresh(game);
  for (const k of answer.slice(1,-1)) assert.equal(attempt(game,won,k),"ok");
  assert.ok(done(game,won.path));
  assert.equal(solution(game,won),null);
});

test("O limite soma as duas viagens de Rande e respeita vitórias antigas",()=>{
  const g=find("rande"), previous=fresh(g);
  for (const k of ["VIG","VIG","COR","PON","VIG"]) attempt(g,previous,k);
  assert.ok(done(g,previous.path));
  const s={...fresh(g.after),previous};
  attempt(g.after,s,"PON");
  assert.equal(errorCount(s),3);
  const win=structuredClone(s);
  attempt(g.after,win,"VIG");
  assert.ok(done(g.after,win.path));
  win.errors=5;
  assert.equal(solution(g.after,win),null);
  attempt(g.after,s,"COR");
  assert.ok(ended(g.after,s));
  assert.deepEqual(solution(g.after,s),g.after.route);
  assert.equal(errorCount(s),4);
});

test("As paragens admitem várias soluçons. Cada produto conta só numha comarca",()=>{
  const g=find("queijos");
  follow(g,"COR MAS TCH BUR ANC BEZ".split(" "));
  follow(g,"COR MAS TCH LUG SAR COU BEZ".split(" "));
  assert.equal(marks(g,["COR","MAS","TCH","LUG","SAR","COU"])[1].code,"LUG");
  const v=find("jantar");
  follow(v,"COR ORD ARC DEC CAR RIB TMO CAL SAL PON VIG".split(" "));
  follow(v,"COR BER COS MUR COM ARC DEC CAR RIB TMO VIG".split(" "));
  const p=find("provincias");
  assert.equal(check(p,["COM"],"CAL"),"trap");
  assert.equal(check(p,["COM"],"ORD"),"province");
  follow(p,["COM","DEC","CHA","OUR"]);
});

test("O rumo, os acessos obrigatórios e o caminho mínimo também se aplicam à meta",()=>{
  assert.equal(check(find("norte"),["BAM","CND","TMO"],"PAR"),"bearing");
  assert.equal(check(find("oeste"),["BEZ","COU"],"VDO"),"bearing");
  assert.equal(check(find("zebreiro"),["BEZ"],"COU"),"entry");
  assert.equal(check(find("interior"),["MAR"],"EUM"),"blocked");
  assert.equal(check(find("curto"),["COS"],"MUR"),"detour");
  for (const g of challenges.filter(g=>g.bearing)) {
    const path=shortest(g,[first(g)]);
    const axis=g.bearing==="x"?"x":"y";
    for (const [i,k] of path.slice(1).entries()) {
      assert.equal(atlas[k][axis]<atlas[path[i]][axis],g.bearing!=="south");
    }
  }
});

test("Nos percursos livres todas as escolhas aceites conservam um caminho à meta",()=>{
  let seed=81493;
  const pick=arr=>arr[(seed=seed*16807%2147483647)%arr.length];
  for (const g of challenges.filter(g=>!g.route)) {
    for(let lap=0;lap<8;lap++){
      const s=fresh(g);
      while(!done(g,s.path)){
        const valid=neighbors(g,s.path.at(-1)).filter(k=>check(g,s.path,k)==="ok");
        assert.ok(valid.length,g.id+" · "+s.path);
        assert.ok(!valid.includes(goal(g)),g.id);
        attempt(g,s,pick(valid));
        assert.ok(s.path.length<=51);
      }
      assert.equal(new Set(s.path).size,s.path.length);
      assert.ok(marks(g,s.path).every(m=>m.code));
    }
  }
});

test("As descobertas de cada etapa correspondem à ordem das comarcas, incluindo reentradas",async()=>{
  const {stages,stageAt}=await import("../por-onde-imos/etapas.mjs");
  const {municipalitiesByComarcaCode}=await import("../src/domain/comarcaMunicipalities.ts");
  for (const [id,locations] of Object.entries(stages)) {
    const g=parts.find(game=>game.id===id);
    assert.ok(g?.route,id);
    assert.equal(g.route.length,locations.length,id);
    for(const [i,code] of g.route.entries()) {
      assert.ok(municipalitiesByComarcaCode[code].length);
      assert.equal(stageAt(g,i),locations[i]);
    }
  }
  assert.notEqual(stageAt(find("ap9"),7),stageAt(find("ap9"),9));
});

test("Todos os lugares oferecidos para cada paragem admitem um percurso",()=>{
  const included=new Set();
  for (const g of challenges) {
    for(const k of shortest(g,[first(g)])) included.add(k);
    if (!g.stops || g.exclusive) continue;
    for(const target of g.stops) {
      for (const k of Object.keys(target.places||{})) {
        const requested={...g,stops:g.stops.map(stop=>stop===target ? {...target,places:{[k]:target.places[k]}} : stop)};
        // A chegada automática do jogo verdadeiro pode preceder a
        // paragem que isolamos na prova. Evitamos essa saída prematura.
        let solution=shortest(requested,[first(g)]);
        const real=fresh(g);
        for (const step of solution.slice(1,-1)) attempt(g,real,step);
        if (!real.path.includes(k)) {
          requested.blocked=[...g.blocked||[],real.path.at(-2)];
          solution=shortest(requested,[first(g)]);
        }
        assert.ok(solution && solution.includes(k),g.id+" · "+k);
        follow(g,solution);
      }
    }
  }
  assert.deepEqual([...included].sort(),[...codes].sort());
});

test("As gravaçons conservam os créditos, a licença e os bytes dos excertos da Logaliza",async()=>{
  const {createHash}=await import("node:crypto");
  const references=JSON.parse(await readFile(new URL("../public/audio/credits.json",import.meta.url),"utf8"));
  const recordings=challenges.filter(g=>g.audio);
  assert.equal(recordings.length,2);
  for (const {audio} of recordings) {
    const file=audio.file.split("/").at(-1);
    const ref=references.find(r=>r.file===file);
    assert.equal(audio.source[1],ref.source);
    assert.equal("CC BY-SA "+audio.license,ref.license.label);
    assert.equal(createHash("sha256").update(await readFile(new URL("../public/audio/"+file,import.meta.url))).digest("hex"),ref.sha256);
  }
});

test("É possível recolher o queijo do Zebreiro em cada umha das cinco comarcas sem duplicar o produto",()=>{
  const g=find("queijos");
  const prefix=["COR","MAS","TCH"];
  const options={BUR:"BUR ANC", LUG:"LUG ANC", ANC:"MAR TNA VDI ANC", SAR:"TME ULH CHA SAR ANC", COU:"TME ULH CHA TLE COU"};
  // Para chegar aos Ancares sem atravessar outro lugar produtor, passa
  // primeiro polo Vale do Íbias a partir da Terra de Návia-eu.
  for(const [code,tail] of Object.entries(options)){
    const path=[...prefix,...tail.split(" "),"BEZ"];
    follow(g,path);
    assert.deepEqual(marks(g,path).map(m=>m.code),["TCH",code]);
  }
});
