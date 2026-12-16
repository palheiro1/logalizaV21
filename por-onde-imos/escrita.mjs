import { byName, codes, nameOf } from "./percursos.mjs";

// Sempre se joga pelo nome da comarca. As grafias alternativas servem
// para a pesquisa, mas só mostramos o nome usado pela Logaliza.
const aliases = {
  ANC:["Os Ancares"], ARC:["Arzúa"], ARN:["A Arnoia"], BAL:["A Baixa Limia"],
  BAM:["Baixo Miño","O Baixo Miño","O Baixo Minho"], BAR:["Barbanza","O Barbanza","A Barbança"],
  BER:["Bergantiños"], BEZ:["Bierzo","O Bierzo","O Berzo","El Bierzo"], BUR:["Burón","Terra de Burón"],
  CAB:["Cabrera","La Cabrera","A Cabreira"], CAR:["Carballiño","O Carballiño","O Carvalhinho"],
  CND:["O Condado"], COR:["Coruña","A Coruña","A Corunha","La Coruña"],
  COS:["Costa de Morte","A Costa da Morte"], COU:["O Courel"], DEC:["Deza","O Deza","O Deça"],
  EUM:["O Eume"], LIM:["A Limia"], MAR:["Mariña","A Mariña","A Marinha"],
  MAS:["Mariñas","As Mariñas","As Marinhas"], MON:["Monterrei","Monterrey"],
  MOR:["O Morrazo","Morrazo","O Morraço"], MUR:["Muros Noia","Muros e Noia"],
  OUR:["Orense"], PAR:["A Paradanta"], PON:["Pontevedra"], RIB:["O Ribeiro"],
  SAL:["O Salnés"], SAR:["Sarria"], SEA:["Sanabria"], TCH:["A Terra Chá","Terra Chã"],
  TME:["Terra de Melide"], TNA:["Terra de Navia Eo","Navia-Eo","Eo-Navia","Terra Eo-Navia","Eu-Návia"],
  ULH:["A Ulloa","Ulloa","A Ulhoa"], VDI:["Val do Ibias","Val de Ibias","Valle de Ibias"],
};

export const normalize = value => String(value).normalize("NFD").toLowerCase().replace(/[^a-z]/g,"");
const lexicon = [...codes].sort(byName).map(code => ({
  code, keys: [...new Set([nameOf(code), ...aliases[code] || []].map(normalize))],
}));

export function matches(value) {
  const part = normalize(value);
  if (!part || /[0-9]/.test(value)) return [];
  return lexicon.map(({code,keys}) => {
    const score = Math.min(...keys.map(k => k === part ? 0 : k.startsWith(part) ? 1 : k.includes(part) ? 2 : 3));
    return {code,score};
  }).filter(item => item.score < 3).sort((a,b) => a.score-b.score).map(item=>item.code);
}

export function exact(value) {
  if (/[0-9]/.test(value)) return "";
  const part = normalize(value);
  return lexicon.find(item=>item.keys.includes(part))?.code || "";
}

// Combobox seguindo o padróm ARIA. O foco permanece no campo, mesmo ao
// navegar polas sugestons. Um campo vazio nunca abre a listagem.
export function typeahead(input, change, submitOnEnter = false) {
  const id = input.id;
  const list = document.getElementById(id+"-list");
  const live = document.getElementById(id+"-status");
  input.setAttribute("role","combobox");
  input.setAttribute("aria-controls",list.id);
  input.setAttribute("aria-autocomplete","list");
  input.setAttribute("aria-expanded","false");
  let choices = [], active = -1, verified = "", blurTimer;

  function close() {
    input.setAttribute("aria-expanded","false");
    input.removeAttribute("aria-activedescendant");
    list.hidden = true;
    list.replaceChildren();
    live.textContent = "";
    choices = [];
    active = -1;
  }
  function set(code) {
    close();
    verified = code || "";
    input.value = verified ? nameOf(verified) : "";
  }
  function select(index) {
    set(choices[index]);
    change();
  }
  function highlight(index) {
    if (!choices.length) return;
    if (active >= 0) list.children[active].setAttribute("aria-selected","false");
    active = (index + choices.length) % choices.length;
    const node = list.children[active];
    input.setAttribute("aria-activedescendant",node.id);
    node.setAttribute("aria-selected","true");
    if (node.offsetTop < list.scrollTop) list.scrollTop = node.offsetTop;
    if (node.offsetTop+node.offsetHeight > list.scrollTop+list.clientHeight) {
      list.scrollTop = node.offsetTop+node.offsetHeight-list.clientHeight;
    }
  }
  function position() {
    if (list.hidden) return;
    const rect = input.getBoundingClientRect();
    const modal = input.closest("dialog")?.getBoundingClientRect();
    const top = window.visualViewport?.offsetTop || 0;
    const bottom = top + (window.visualViewport?.height || innerHeight);
    const above = rect.top - Math.max(top,modal?.top || 0);
    const below = Math.min(bottom,modal?.bottom || bottom)-rect.bottom;
    const up = above >= 250 || above >= below;
    list.classList.toggle("below",!up);
    list.style.maxHeight = Math.max(44,Math.min(224,(bottom-top)*.48,(up?above:below)-14))+"px";
  }
  function offer() {
    close();
    verified = exact(input.value);
    const term = input.value.trim();
    if (term) {
      choices = matches(term);
      choices.forEach((code,i) => {
        const node = document.createElement("li");
        node.id = id+"-option-"+code;
        node.setAttribute("role","option");
        node.setAttribute("aria-selected","false");
        node.dataset.index = i;
        node.textContent = nameOf(code);
        list.append(node);
      });
      if (!choices.length) {
        const node=document.createElement("li");
        node.setAttribute("role","presentation");
        node.textContent = "Nom encontramos essa comarca.";
        list.append(node);
      }
      live.textContent = choices.length === 1 ? "Umha sugestom." : choices.length+" sugestons.";
      input.setAttribute("aria-expanded","true");
      list.hidden=false;
      list.scrollTop=0;
      position();
      highlight(0);
    }
    change();
  }

  input.addEventListener("input",e=>{ if (!e.isComposing) offer(); });
  input.addEventListener("compositionend",offer);
  input.addEventListener("focus",()=>{clearTimeout(blurTimer);if (verified) input.select();});
  input.addEventListener("blur",()=>{ blurTimer=setTimeout(()=>{ close(); change(); },150); });
  input.addEventListener("keydown",e=>{
    if (e.isComposing) return;
    if (e.key==="Escape" && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      close();
      change();
    } else if (e.key==="ArrowDown" || e.key==="ArrowUp") {
      if (!input.value.trim()) return;
      e.preventDefault();
      if (list.hidden) offer();
      else highlight(active+(e.key==="ArrowDown"?1:-1));
    } else if (e.key==="Enter" && active>=0) {
      e.preventDefault();
      select(active);
      if (submitOnEnter) input.form.requestSubmit();
    } else if (e.key==="Tab" && active>=0 && choices.length===1) {
      select(active);
    }
  });
  list.addEventListener("mousedown",e=>e.preventDefault());
  list.addEventListener("click",e=>{
    const item=e.target.closest("[role=option]");
    if (!item) return;
    clearTimeout(blurTimer);
    select(+item.dataset.index);
    input.focus({preventScroll:true});
  });
  window.addEventListener("resize",position);
  window.visualViewport?.addEventListener("resize",position);
  window.visualViewport?.addEventListener("scroll",position);
  input.closest("dialog")?.addEventListener("scroll",position);

  return { set, close, position, value: () => verified, suggestion: () => choices[active] || verified };
}
