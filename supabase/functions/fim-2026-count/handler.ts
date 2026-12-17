const sites = new Set([
  "https://logaliza.vercel.app",
  "https://logaliza-v21.vercel.app",
]);

type Settings = { url?: string; anon?: string; service?: string };

// The gateway verifies the JWT. Only accept the site's common public key,
// never a player's session. Do not copy incoming headers into the DB request.
export async function countMilestone(request: Request, settings: Settings) {
  const origin = request.headers.get("origin");
  if (!origin || !sites.has(origin)) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const reply = (status: number) => new Response(null, { status, headers });
  if (request.method === "OPTIONS") return reply(204);
  if (request.method !== "POST") return reply(405);
  if (
    request.headers.get("dnt") === "1" ||
    request.headers.get("sec-gpc") === "1"
  )
    return reply(204);
  const { url, anon, service } = settings;
  if (!url || !anon || !service) return reply(503);
  if (request.headers.get("authorization") !== "Bearer " + anon)
    return reply(403);
  if (
    new URL(request.url).search ||
    Number(request.headers.get("content-length")) > 8
  )
    return reply(400);

  try {
    const milestone = await request.text();
    if (milestone !== "start" && milestone !== "complete") return reply(400);
    const result = await fetch(url + "/rest/v1/rpc/count_fim_2026", {
      method: "POST",
      headers: {
        apikey: service,
        Authorization: "Bearer " + service,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ milestone }),
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    await result.body?.cancel();
    return reply(result.ok ? 204 : 502);
  } catch {
    return reply(502);
  }
}
