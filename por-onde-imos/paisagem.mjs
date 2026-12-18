import { atlas } from "./atlas.mjs";
import { atlasMatrix, cando, sections, tambre, towns } from "./geografia.mjs";
import { features, tracks } from "./tracados.mjs";
import { done, first, goal } from "./percursos.mjs";

// Ajuste afim entre Web Mercator e o mapa impresso da Logaliza.
export function onAtlas([x,y]) {
  const [a,b,c,d,e,f] = atlasMatrix;
  return [a*x+c*y+e, b*x+d*y+f];
}

export const trace = game => sections[game.id] || tracks[game.id];

// Quadrícula Web Mercator de geografia.mjs. Só ligamos os pontos
// documentados de umha etapa depois de acertar a comarca correspondente.
export function locationOnAtlas([lon,lat]) {
  const x = ((lon+180)/360*512-241)*256;
  const y = (256*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)-185)*256;
  return onAtlas([x,y]);
}

export function waypoint(code) {
  // A vila de Noia está ao sul da foz do Tambre.
  if (code === "MUR") return onAtlas(towns.MUR);
  return [atlas[code].x, atlas[code].y];
}

const crossings = { LUGSAR:"porto", CHATLE:"belesar" };

// Cada acerto acrescenta um troço. O primeiro inclui a saída da comarca
// de partida. Os erros e as mudanças de modo conservam a linha.
export function revealed(game,path) {
  if (path.length < 2) return [];
  if (game.passages) {
    return game.passages.slice(1,path.length).map(({sites},i) =>
      [game.passages[i].sites.at(-1),...sites].map(locationOnAtlas));
  }
  const parts=trace(game);
  if (!parts) {
    return path.slice(1).map((code,i)=>{
      const from=waypoint(path[i]), to=waypoint(code);
      const pair=path[i]+code;
      if (game.id==="passo" && crossings[pair]) {
        return [from,onAtlas(features.passos[pair==="LUGSAR"?0:1]),to];
      }
      // Na viagem anterior à ponte a comarca de Ponte Vedra é
      // atravessada por Ponte Sampaio, no fundo da ria, longe do centro.
      if (game.id==="rande" && pair==="MORPON") return [from,onAtlas([694.53,1125.19]),onAtlas([705.92,1126.67])];
      if (game.id==="rande" && pair==="PONVIG") return [onAtlas([705.92,1126.67]),onAtlas([705.92,1156.71]),to];
      if (game.id==="rande-1990" && pair==="MORVIG") return [from,...features.rande.map(onAtlas),to];
      if (game.id==="zebreiro" && i===0) return [from,...features.zebreiro.map(onAtlas),to];
      return [from,to];
    });
  }
  return parts.slice(1,path.length).map((part,i)=>
    (i ? part : [...parts[0],...part.slice(1)]).map(onAtlas));
}

export function reached(game,path) {
  if (path.length<2) return null;
  if (game.id==="bacia") return { name:"Bacia do Minho",basin:features.bacia.map(onAtlas) };
  if (game.id==="passo") {
    const key=path.map((k,i)=>crossings[path[i-1]+k]).find(Boolean);
    if (key) return { name:key==="porto"?"Porto Marim":"Belesar",river:features[key].map(onAtlas) };
  }
  if (game.id==="zebreiro") return { name:"O Zebreiro",road:features.zebreiro.map(onAtlas) };
  if (game.id==="rande-1990") return { name:"Ponte de Rande",road:features.rande.map(onAtlas) };
  return null;
}

export function avoided(game,path) {
  if (!done(game,path)) return null;
  if (game.id==="cando") return { name:"Serra do Cando", polygon:cando.map(onAtlas) };
  if (game.id==="ancares") return { name:"ZEPA dos Ancares", polygon:features.ancares.map(onAtlas) };
  if (game.id==="tambre") return { name:"Rio Tambre", river:tambre.map(onAtlas) };
  return null;
}

export function areaStyle(game,state,code) {
  const {path,misses}=state;
  if (misses.includes(code)) return "err";
  if (path.includes(code,1)) return "visited";
  if (code===first(game)) return "origin";
  if (code===goal(game)) return "destination";
  if (done(game,path)) {
    if (code===game.ring) return "core";
    if (!["cando","ancares"].includes(game.id) && game.blocked?.includes(code)) return "banned";
  }
  return "";
}
