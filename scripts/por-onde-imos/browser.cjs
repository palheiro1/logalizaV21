// Run from test-postgres.sh with ROTAS_SITE pointing to the local Vite build.
// Intercept Supabase before any HTTP request. Fake accounts live in the
// disposable PostgreSQL cluster only, never on a public leaderboard.
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const site = new URL(process.env.ROTAS_SITE);
assert.equal(site.hostname, "127.0.0.1");
assert.ok(process.env.PGHOST.startsWith("/tmp/"));
function sql(query, ...args) {
  const values = args.flatMap((arg, i) => ["-v", "v" + i + "=" + String(arg)]);
  const result = execFileSync(
    "psql",
    ["-XAtq", "-v", "ON_ERROR_STOP=1", ...values],
    { input: query, encoding: "utf8" }
  );
  return JSON.parse(result.trim());
}
const accounts = ["1", "2", "3"].map(
  (n) => "10000000-0000-0000-0000-00000000000" + n
);
assert.equal(
  sql(
    "select to_json(username) from public.user_profiles where id=:'v0'",
    accounts[0]
  ),
  "Test 1"
);
assert.equal(sql("select count(*) from rotas_private.runs"), 0);
function fixtureDay(day) {
  assert.match(day, /^\d{4}-\d{2}-\d{2}$/);
  sql(`create or replace function rotas_private.game_day() returns date language sql stable set search_path = ''
as $$ select date '${day}' $$; select 1`);
}
fixtureDay("2026-12-15");
const failures = [];
async function open(browser, index, viewport) {
  const page = await browser.newPage({
    viewport,
    timezoneId: "Europe/Madrid",
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (err) => failures.push(err.message));
  const uid = accounts[index];
  if (uid)
    await page.addInitScript((id) => {
      const token =
        "test." +
        btoa(
          JSON.stringify({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600 })
        ) +
        ".test";
      localStorage.setItem(
        "sb-klqazjpyzxvsehgnjdth-auth-token",
        JSON.stringify({
          access_token: token,
          refresh_token: "fixture",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: {
            id,
            email: "fixture@example.invalid",
            aud: "authenticated",
            role: "authenticated",
            user_metadata: {},
            app_metadata: { provider: "email" },
          },
        })
      );
    }, uid);
  let lose = false;
  await page.route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (url.origin === site.origin) return route.continue();
    if (url.hostname !== "klqazjpyzxvsehgnjdth.supabase.co")
      return route.abort();
    const reply = (json) =>
      route.fulfill({ json, headers: { "access-control-allow-origin": "*" } });
    if (request.method() === "OPTIONS") return reply({});
    const api = url.pathname.split("/").pop();
    const arg = request.postDataJSON() || {};
    const asMember =
      "begin;set local role authenticated;set local request.jwt.claim.sub=:'v0';";
    if (api === "user_profiles" && request.method() === "GET")
      return reply(
        sql(
          "select json_agg(p) from public.user_profiles p where id=:'v0'",
          uid
        )
      );
    if (api === "get_imos_day")
      return reply(sql("set role anon;select public.get_imos_day()"));
    if (api === "get_imos_monthly_leaderboard")
      return reply(
        sql(
          (uid ? asMember : "begin;set local role anon;") +
            "select public.get_imos_monthly_leaderboard(:'v1');commit;",
          uid,
          arg.previous_month
        )
      );
    if (api === "play_imos" && uid) {
      const data = sql(
        asMember +
          `select public.play_imos(:'v1',:'v2',:'v3',:'v4',nullif(:'v5',''),:'v6',:'v7',
        array(select jsonb_array_elements_text(:'v8'::jsonb)));commit;`,
        uid,
        arg.expected_user,
        arg.target_day,
        arg.challenge,
        arg.command,
        arg.region || "",
        arg.expected_version,
        arg.request_id,
        JSON.stringify(arg.suffix)
      );
      if (lose && arg.command === "pick") {
        lose = false;
        return route.abort("failed");
      }
      return reply(data);
    }
    failures.push("Unexpected request " + api);
    return route.abort();
  });
  await page.goto(site.href);
  await page.locator("#board").waitFor();
  await page.waitForFunction(
    () =>
      document.querySelector("#answer").getAttribute("aria-busy") === "false"
  );
  assert.equal(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight
    ),
    true
  );
  return {
    page,
    lose: () => {
      lose = true;
    },
  };
}
const pick = async (page, name) => {
  await page.fill("#guess", name);
  await page.press("#guess", "Enter");
  await page.waitForFunction(
    () =>
      document.querySelector("#answer").getAttribute("aria-busy") === "false"
  );
};
async function run(browser) {
  const mobile = { width: 320, height: 568 };
  const { page: guest } = await open(browser, null, mobile);
  await guest.click("#standings");
  await guest.locator("#league .month").waitFor();
  await guest.click("#league .join");
  await guest.locator('input[type="email"]').waitFor();
  await guest.close();
  const a = await open(browser, 0, mobile);
  const { page } = a;
  assert.equal(await page.textContent("#myPoints"), "Pré-temporada");
  if (process.env.ROTAS_SHOTS)
    await page.screenshot({ path: process.env.ROTAS_SHOTS + "/small.png" });
  await page.click("#easy");
  await page.click("#keep");
  assert.equal(await page.getAttribute("#easy", "aria-checked"), "false");
  await pick(page, "Vigo");
  await pick(page, "Vigo");
  await pick(page, "Courel");
  assert.match(await page.textContent("#journey"), /Courel/);
  const { page: other } = await open(browser, 0, { width: 1250, height: 755 });
  assert.match(await other.textContent("#journey"), /Courel/);
  a.lose();
  await pick(page, "Terra de Lemos");
  await page.locator("#retryBox").waitFor();
  await page.click("#retry");
  await page.waitForSelector("#answer[aria-busy=false]");
  assert.match(await page.textContent("#journey"), /Terra de Lemos/);
  await pick(other, "Vigo");
  assert.match(await other.textContent("#journey"), /Terra de Lemos/);
  for (const name of ["Ourense", "Ribeiro", "Paradanta", "Condado"])
    await pick(other, name);
  assert.equal(await other.textContent("#myPoints"), "75 pontos");
  await other.click("#myPoints");
  await other.locator("#league .mine").waitFor();
  assert.match(await other.textContent("#league .personal"), /#1 · 75/);
  if (process.env.ROTAS_SHOTS)
    await other.screenshot({ path: process.env.ROTAS_SHOTS + "/league.png" });
  await other.locator("#league .league-tabs button").last().click();
  await other
    .locator("#league .month")
    .filter({ hasText: /novembro/i })
    .waitFor();
  assert.equal(await other.locator("#league .mine").count(), 0);
  await other.click("#league .close");
  await other.goto(site.href + "?rota=folha");
  await other.waitForSelector("#board");
  assert.equal(await other.textContent("#myPoints"), "Treino");
  await other.click("#choose");
  await other.click("#daily");
  await other.waitForSelector("#result");
  assert.equal(await other.textContent("#myPoints"), "75 pontos");
  await other.close();
  const { page: b } = await open(browser, 1, { width: 390, height: 844 });
  assert.doesNotMatch(await b.textContent("#journey"), /Courel/);
  await pick(b, "Courel");
  await b.click("#easy");
  await b.click("#train");
  await b.waitForSelector("#easy[aria-checked=true]");
  assert.equal(await b.textContent("#myPoints"), "Treino");
  await b.click("#easy");
  await pick(b, "Terra de Lemos");
  await b.reload();
  await b.waitForSelector("#answer[aria-busy=false]");
  assert.equal(await b.textContent("#myPoints"), "Treino");
  assert.match(await b.textContent("#journey"), /Terra de Lemos/);
  assert.equal(
    sql("select count(*) from rotas_private.runs where status='finished'"),
    1
  );
  fixtureDay("2026-12-18");
  const { page: cheese } = await open(browser, 0, { width: 369, height: 800 });
  for (const name of ["Ordes", "Ulhoa", "Arçua", "Deça", "Chantada", "Terra de Lemos"])
    await pick(cheese, name);
  await cheese.setViewportSize({ width: 369, height: 360 });
  await pick(cheese, "Courel");
  await cheese.waitForSelector("body.writing #finds li:not(.found)");
  assert.match(await cheese.textContent("#message"), /Falta Sam Simom da Costa/);
  assert.match(await cheese.textContent("#finds .found"), /Zebreiro/);
  assert.match(await cheese.textContent("#legend"), /6 passos · Erros 1\/4/);
  await pick(cheese, "Berzo");
  await pick(cheese, "Berzo");
  assert.match(await cheese.textContent("#message"), /Sam Simom da Costa/);
  await pick(cheese, "Eume");
  assert.match(await cheese.textContent("#message"), /Mais um erro/);
  assert.equal(await cheese.isVisible("#share"), false);
  await cheese.setViewportSize({ width: 369, height: 800 });
  await pick(cheese, "Vigo");
  await cheese.waitForSelector("#result");
  assert.equal(await cheese.textContent("#myPoints"), "0 pontos");
  assert.equal(await cheese.textContent("#score"), "6 passos · 4 erros");
  assert.equal(await cheese.textContent("#victory"), "Limite de erros");
  assert.equal(await cheese.isVisible("#guess"), false);
  assert.equal(await cheese.isVisible("[data-code=TCH].remaining"), true);
  await cheese.reload();
  await cheese.waitForSelector("#result");
  await cheese.click("#trip");
  assert.match(await cheese.textContent("#tripDetails"), /Sam Simom da Costa · Vilalba \(Terra Chá\)/);
  await cheese.click("#detail .close");
  await cheese.click("#choose");
  await cheese.click('#games [data-id="queijos"]');
  assert.match(await cheese.textContent("#legend"), /Erros 0\/4/);
  assert.equal(await cheese.textContent("#myPoints"), "Treino");
  await cheese.close();
  const { challenges, first, shortest, nameOf } = await import(
    "../../por-onde-imos/percursos.mjs"
  );
  for (const [when, slug] of [
    ["2026-12-17", "rande"],
    ["2026-12-18", "queijos"],
    ["2026-12-27", "curto"],
    ["2027-07-08", "pelerinaxes"],
  ]) {
    fixtureDay(when);
    const { page: c } = await open(browser, 2, { width: 375, height: 667 });
    const game = challenges.find((g) => g.id === slug);
    for (const leg of [game, game.after].filter(Boolean)) {
      for (const code of shortest(leg, [first(leg)]).slice(1, -1))
        await pick(c, nameOf(code));
      if (leg.after) {
        await c.reload();
        await c.waitForSelector("#answer[aria-busy=false]");
      }
    }
    await c.waitForSelector("#result");
    assert.equal(await c.textContent("#myPoints"), "120 pontos");
    await c.close();
  }
  assert.deepEqual(failures, []);
  console.log(
    "Login panel, account isolation, two devices, lost response, final points, monthly board, replays and easy mode passed"
  );
}
(async () => {
  const browser = await chromium.launch();
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
