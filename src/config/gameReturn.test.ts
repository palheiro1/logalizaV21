import { consumeGameReturn, getAuthRedirectUrl } from "./app";

test("Google login returns to the selected route without forwarding credentials", () => {
  history.replaceState(
    null,
    "",
    "/como-chegar/?rota=com-vdo&dia=2026-12-14&next=https://example.com"
  );
  expect(getAuthRedirectUrl()).toBe(location.origin);
  history.replaceState(null, "", "/");
  expect(consumeGameReturn()).toBeNull();
  history.replaceState(null, "", "/#access_token=example");
  expect(consumeGameReturn()).toBe("/como-chegar/?rota=com-vdo&dia=2026-12-14");
  expect(consumeGameReturn()).toBeNull();
  history.replaceState(null, "", "/");
});

test("Por onde imos keeps only the challenge and date for the OAuth return", () => {
  for (const route of ["ap9", "livre-COM-OUR-"]) {
    history.replaceState(
      null,
      "",
      "/por-onde-imos/?rota=" + route + "&dia=2026-12-15&next=/admin"
    );
    getAuthRedirectUrl();
    history.replaceState(null, "", "/?code=secret");
    expect(consumeGameReturn()).toBe(
      "/por-onde-imos/?rota=" + route + "&dia=2026-12-15"
    );
    expect(consumeGameReturn()).toBeNull();
  }
  history.replaceState(
    null,
    "",
    "/por-onde-imos/?rota=//example.com&dia=tomorrow"
  );
  getAuthRedirectUrl();
  history.replaceState(null, "", "/#access_token=secret");
  expect(consumeGameReturn()).toBe("/por-onde-imos/");
  history.replaceState(null, "", "/");
});

test("keeps a challenge over OAuth without copying credentials, redirects or arbitrary query strings", () => {
  const challenge = "#reto=1234567890abcdefghijk";
  history.replaceState(
    {},
    "",
    "/fim-2026/?jogar=1&next=https://example.com" + challenge
  );
  getAuthRedirectUrl();
  history.replaceState({}, "", "/?code=private#access_token=secret");
  expect(consumeGameReturn()).toBe("/fim-2026/?jogar=1" + challenge);
  expect(consumeGameReturn()).toBeNull();
  history.replaceState(
    {},
    "",
    "/fim-2026/?prova=1#reto=123456789012345678&access_token=secret"
  );
  getAuthRedirectUrl();
  expect(JSON.stringify(sessionStorage)).not.toContain("secret");
  history.replaceState({}, "", "/?code=private");
  expect(consumeGameReturn()).toBe("/fim-2026/");
  history.replaceState({}, "", "/");
});
