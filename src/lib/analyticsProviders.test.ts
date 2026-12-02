import { expect, test, vi } from "vitest";
import { inject } from "@vercel/analytics";
import { injectSpeedInsights } from "@vercel/speed-insights";
import { configureAnalytics } from "./analyticsProviders";
import { saveConsent } from "./gameAnalytics";

vi.mock("@vercel/analytics", () => ({ inject: vi.fn(), track: vi.fn() }));
vi.mock("@vercel/speed-insights", () => ({ injectSpeedInsights: vi.fn() }));

test("counts visits without campaign tags by default and requires consent for additional analytics", () => {
  localStorage.clear();
  history.replaceState({}, "", "/");
  const url = "https://logaliza.vercel.app/?utm_source=facebook&fbclid=private#token";
  const pageview = { type: "pageview" as const, url };
  const event = { type: "event" as const, url };

  configureAnalytics();
  expect(inject).toHaveBeenCalledTimes(1);
  const send = vi.mocked(inject).mock.calls[0][0]!.beforeSend!;
  expect(send(pageview)?.url).toBe("https://logaliza.vercel.app/");
  expect(send(event)).toBeNull();
  expect(injectSpeedInsights).not.toHaveBeenCalled();
  expect(window["ga-disable-G-QV9JMD11ZD"]).toBe(true);
  expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();

  history.replaceState({}, "", "?utm_source=logaliza_qa&utm_medium=test");
  expect(send(pageview)).toBeNull();
  history.replaceState({}, "", "/");

  saveConsent("granted");
  configureAnalytics();
  configureAnalytics();
  expect(inject).toHaveBeenCalledTimes(1);
  expect(injectSpeedInsights).toHaveBeenCalledTimes(1);
  const sendVital = vi.mocked(injectSpeedInsights).mock.calls[0][0]!.beforeSend!;
  const vital = { type: "vital" as const, url };
  expect(sendVital(vital)).toEqual({ ...vital, url: "https://logaliza.vercel.app/?utm_source=facebook" });
  expect(send(pageview)?.url).toBe("https://logaliza.vercel.app/?utm_source=facebook");
  expect(send(event)?.url).toBe("https://logaliza.vercel.app/?utm_source=facebook");

  history.replaceState({}, "", "?utm_source=logaliza_qa&utm_medium=test");
  expect(send(pageview)).toBeNull();
  expect(send(event)).not.toBeNull();
  expect(sendVital(vital)).toBeNull();
  history.replaceState({}, "", "/");

  document.cookie = "_ga=test; Path=/";
  saveConsent("denied");
  configureAnalytics();
  expect(send(pageview)).toBeNull();
  expect(send(event)).toBeNull();
  expect(sendVital(vital)).toBeNull();
  expect(document.cookie).not.toContain("_ga=");
});

test("honours a previous refusal before loading either Vercel script", async () => {
  vi.clearAllMocks();
  vi.resetModules();
  saveConsent("denied");

  const { configureAnalytics } = await import("./analyticsProviders");
  configureAnalytics();

  expect(inject).not.toHaveBeenCalled();
  expect(injectSpeedInsights).not.toHaveBeenCalled();
});
