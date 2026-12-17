// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { countMilestone } from "./handler";

const settings = {
  url: "https://db.example",
  anon: "common",
  service: "server-only",
};
const site = "https://logaliza.vercel.app";
const endpoint = settings.url + "/functions/v1/fim-2026-count";
const send = (body: string, extra = {}) =>
  countMilestone(
    new Request(endpoint, {
      method: "POST",
      headers: { origin: site, authorization: "Bearer common", ...extra },
      body,
    }),
    settings
  );

afterEach(() => vi.unstubAllGlobals());

test("preflight succeeds for both public hosts and cannot increment either counter", async () => {
  const db = vi.fn();
  vi.stubGlobal("fetch", db);
  for (const origin of [site, "https://logaliza-v21.vercel.app"]) {
    const res = await countMilestone(
      new Request(endpoint, { method: "OPTIONS", headers: { origin } }),
      settings
    );
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(origin);
  }
  expect(db).not.toHaveBeenCalled();
});

test("rejects other origins, sessions, extra data and unsolicited values", async () => {
  const db = vi.fn();
  vi.stubGlobal("fetch", db);
  expect(
    (await send("start", { origin: "https://preview.example" })).status
  ).toBe(403);
  expect(
    (await send("start", { authorization: "Bearer player-token" })).status
  ).toBe(403);
  expect((await send("start", { dnt: "1" })).status).toBe(204);
  expect((await send("complete", { "sec-gpc": "1" })).status).toBe(204);
  expect((await send("start\n")).status).toBe(400);
  expect((await send('{"score":7}')).status).toBe(400);
  expect(db).not.toHaveBeenCalled();
});

test.each(["start", "complete"])(
  "forwards only %s to the fixed database function",
  async (milestone) => {
    const db = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", db);
    const res = await send(milestone, {
      "user-agent": "private-client",
      "x-forwarded-for": "192.0.2.1",
    });
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(db).toHaveBeenCalledOnce();
    expect(db).toHaveBeenCalledWith(
      settings.url + "/rest/v1/rpc/count_fim_2026",
      {
        headers: {
          apikey: "server-only",
          Authorization: "Bearer server-only",
          "Content-Type": "application/json",
        },
        method: "POST",
        body: JSON.stringify({ milestone }),
        signal: expect.any(AbortSignal),
        redirect: "error",
      }
    );
  }
);

test("does not return database error details or retry a possible write", async () => {
  const db = vi.fn().mockRejectedValue(new Error("database details"));
  vi.stubGlobal("fetch", db);
  const res = await send("start");
  expect(res.status).toBe(502);
  expect(await res.text()).toBe("");
  expect(db).toHaveBeenCalledOnce();
});
