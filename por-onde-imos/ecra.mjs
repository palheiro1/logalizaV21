// O tabuleiro ocupa a altura que resta depois da cabeceira. Em alguns
// telemóveis o teclado só muda a janela visual, sem mudar a altura em CSS.
const board = document.getElementById("board");
const map = document.getElementById("map");
const play = board.querySelector(".play");
const journey = document.getElementById("journey");
const input = document.getElementById("guess");
const viewport = window.visualViewport;

function viewportSize() {
  // Ao ampliar a página, deixa que o navegador faça o zoom e o deslocamento.
  const normal = viewport && Math.abs(viewport.scale-1) < .02;
  const height = Math.floor(normal ? Math.min(viewport.height,innerHeight) : innerHeight);
  const offset = normal ? Math.max(0,Math.floor(viewport.offsetTop)) : 0;
  const writing = document.activeElement===input && !input.closest("[hidden]") &&
    (height<300 || (innerWidth<540 && height<510) || height<innerHeight-115);
  document.body.style.setProperty("--visible",height+"px");
  document.body.style.setProperty("--offset",offset+"px");
  document.body.classList.toggle("writing",writing);
  document.body.classList.toggle("low",height<490);
  document.body.classList.toggle("shallow",height<305);
}

export function fitBoard() {
  viewportSize();
  const finished=board.classList.contains("finished");
  board.classList.remove("compact","folded","short");
  // Mede o enunciado, as paragens e a descoberta reais. A mesma largura
  // pode dar alturas muito diferentes segundo a letra e a viagem.
  const bounds = board.getBoundingClientRect();
  const minMap = Math.min(finished ? 222 : 246, map.clientWidth*.66, bounds.height*.42);
  function fits() {
    return play.getBoundingClientRect().bottom<=bounds.bottom-2 && map.clientHeight>=minMap;
  }
  if (!fits()) board.classList.add("compact");
  if (!fits() && finished) board.classList.add("folded");
  if (!fits()) board.classList.add("short");
  if (!finished) journey.scrollLeft=journey.scrollWidth;
}

export function setupViewport(redraw) {
  let frame;
  function resized() {
    if (frame) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      redraw();
    });
  }
  window.addEventListener("resize",resized);
  window.addEventListener("pageshow",resized);
  viewport?.addEventListener("resize",resized);
  viewport?.addEventListener("scroll",resized);
  input.addEventListener("focus",resized);
  input.addEventListener("blur",resized);
  document.fonts?.ready.then(resized);
  const list=document.getElementById("games");
  list.addEventListener("scroll",showRange);
  new ResizeObserver(updatePages).observe(list);
  document.getElementById("earlier").onclick=()=>turnPage(-1);
  document.getElementById("later").onclick=()=>turnPage(1);
}

// Mede o título mais alto da categoria, incluídos os estados de partida.
// Reparte o espaço entre filas inteiras e alinha também a última página.
export function updatePages() {
  const list=document.getElementById("games");
  if (!list.clientHeight || !list.children.length) return;
  const height=list.getBoundingClientRect().height;
  const anchor=Math.round(list.scrollTop/(list.firstElementChild.offsetHeight+2));
  list.style.removeProperty("--row");
  list.style.removeProperty("--space");
  const tallest=Math.max(...Array.from(list.children,b=>b.getBoundingClientRect().height));
  const count=Math.max(1,Math.floor(height/(tallest+2)));
  const row=height/count;
  list.style.setProperty("--row",(row-2)+"px");
  list.style.setProperty("--space",((count-list.children.length%count)%count)*row+"px");
  list.scrollTop=Math.floor(anchor/count)*height;
  showRange();
}

function visiblePage() {
  const list=document.getElementById("games");
  if (!list.clientHeight || !list.children.length) return null;
  const box=list.getBoundingClientRect();
  const rows=Array.from(list.children,button=>button.getBoundingClientRect());
  const start=Math.max(0,rows.findIndex(r=>r.top>=box.top-1));
  let end=start;
  while (end+1<rows.length && rows[end+1].bottom<=box.bottom+1) end++;
  return {list,box,rows,start,end};
}

function showRange() {
  const page=visiblePage();
  if (!page) return;
  const {start,end,rows}=page;
  document.getElementById("gamePages").hidden=end-start+1===rows.length;
  document.getElementById("earlier").disabled=start===0;
  document.getElementById("later").disabled=end===rows.length-1;
  const range=document.getElementById("range");
  const text=(start===end ? start+1 : (start+1)+"–"+(end+1))+" / "+rows.length;
  if (range.textContent!==text) range.textContent=text;
}

function turnPage(direction) {
  const list=document.getElementById("games");
  list.scrollTop+=direction*list.clientHeight;
  showRange();
}
