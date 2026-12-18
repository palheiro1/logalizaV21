// Prova visual do HTML autónomo. Usa Playwright e um navegador já instalado.
// node scripts/test-rotas-ecra.cjs [chromium|firefox|webkit]
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const playwright = require("playwright");

const engine = process.argv[2] || "chromium";
const site = process.env.ROTAS_SITE || pathToFileURL(join(__dirname, "../output/por-onde-imos.html")).href;
const screens = [[320,568], [568,320], [375,667], [390,844], [768,1024], [1366,768]];

async function test(browser) {
  const { challenges, first, shortest, nameOf } = await import("../por-onde-imos/percursos.mjs");
  const games = challenges.map(game => ({
    id:game.id, day:game.weekday, fact:game.fact,
    answers:[game,game.after].filter(Boolean).flatMap(g =>
      shortest(g,[first(g)]).slice(1,-1).map(nameOf)),
  }));
  const page = await browser.newPage({ timezoneId:"Europe/Madrid", reducedMotion:"reduce" });
  const errors = [];
  page.on("pageerror",error => errors.push(error.message));
  await page.clock.setFixedTime(new Date("2026-12-14T12:00:00Z"));
  await page.goto(site);
  await page.locator("#board").waitFor();
  for (const [width,height] of screens) {
    await page.setViewportSize({width,height});
    const failures = await page.evaluate(async games => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const el = id => document.getElementById(id);
      const box = id => el(id).getBoundingClientRect();
      const failures = [];
      function check(id,step) {
        const root = document.documentElement;
        if (root.scrollHeight>innerHeight || root.scrollWidth>innerWidth || scrollY)
          failures.push([id,step,"página"]);
        const playing = el("result").hidden;
        const credit = document.querySelector(".play .galeguia-credit").getBoundingClientRect();
        if (playing ? credit.height : !credit.height || credit.top<box("advance").bottom || credit.bottom>innerHeight+.5)
          failures.push([id,step,"assinatura"]);
        const controls = playing ? ["guess","go","message"] : ["share","advance","copy","trip"];
        for (const name of ["map","title",...controls]) {
          const r = box(name);
          if (!r.width || !r.height || r.top<0 || r.bottom>innerHeight+.5 || r.left<0 || r.right>innerWidth+.5)
            failures.push([id,step,name]);
        }
      }
      for (const game of games) {
        el("choose").click();
        el("categories").children[game.day].click();
        const button = el("games").querySelector('[data-id="'+game.id+'"]');
        const list = box("games");
        const inside = () => {
          const r = button.getBoundingClientRect();
          return r.top>=list.top-1 && r.bottom<=list.bottom+1;
        };
        for (let i=0;i<el("games").childElementCount && !inside();i++) el("later").click();
        if (!inside() || el("picker").scrollHeight>el("picker").clientHeight)
          failures.push([game.id,0,"catálogo"]);
        button.click();
        check(game.id,0);
        for (const [index,answer] of game.answers.entries()) {
          const input = el("guess");
          input.value=answer;
          input.dispatchEvent(new Event("input",{bubbles:true}));
          input.form.requestSubmit();
          check(game.id,index+1);
        }
        if (el("result").hidden || el("fact").textContent!==game.fact)
          failures.push([game.id,"meta","descoberta"]);
        if (box("read").height) {
          el("read").click();
          if (!el("detail").open || !el("reading").textContent.includes(game.fact))
            failures.push([game.id,"meta","leitura"]);
          el("detail").close();
        }
      }
      return failures;
    },games);
    assert.deepEqual(failures.slice(0,10),[]);
    console.log(engine,width+" × "+height,games.length+" desafios");
  }
  assert.deepEqual(errors,[]);
}

(async () => {
  assert.ok(["chromium","firefox","webkit"].includes(engine));
  const browser = await playwright[engine].launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH});
  try { await test(browser); }
  finally { await browser.close(); }
})().catch(error => {
  console.error(error);
  process.exitCode=1;
});
