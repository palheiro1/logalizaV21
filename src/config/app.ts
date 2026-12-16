const DEFAULT_APP_URL = "https://logaliza.vercel.app";

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

export const APP_URL = normalizeUrl(
  import.meta.env.VITE_PUBLIC_APP_URL ??
    import.meta.env.REACT_APP_PUBLIC_APP_URL ??
    DEFAULT_APP_URL
);

const gameReturnKey = "logaliza.oauth.return";

function routeSearch(search: string, game: string) {
  const request = new URLSearchParams(search);
  const known = new URLSearchParams();
  const route = request.get("rota") || "";
  const day = request.get("dia") || "";
  const pattern =
    game === "por-onde-imos"
      ? /^[a-z0-9][a-z0-9-]{0,47}$/i
      : /^[a-z]{3}-[a-z]{3}(-[a-z]{3})?$/i;
  if (pattern.test(route)) known.set("rota", route);
  if (/^\d{4}-\d{2}-\d{2}$/.test(day)) known.set("dia", day);
  return known.toString();
}

export function consumeGameReturn(): string | null {
  if (!/(?:^|[?#&])(access_token|code)=/.test(location.search + location.hash))
    return null;
  try {
    const raw = sessionStorage.getItem(gameReturnKey);
    if (!raw) return null;
    sessionStorage.removeItem(gameReturnKey);
    const saved = JSON.parse(raw);
    if (!Number.isFinite(saved.expires) || saved.expires < Date.now())
      return null;
    const game = saved.game === "por-onde-imos" ? saved.game : "como-chegar";
    const search = routeSearch(saved.search, game);
    return "/" + game + "/" + (search ? "?" + search : "");
  } catch {
    return null;
  }
}

export function getAuthRedirectUrl(): string {
  if (typeof window !== "undefined" && window.location.origin) {
    try {
      const game = /^\/(como-chegar|por-onde-imos)\/?$/.exec(
        location.pathname
      )?.[1];
      if (game) {
        sessionStorage.setItem(
          gameReturnKey,
          JSON.stringify({
            game,
            search: routeSearch(location.search, game),
            expires: Date.now() + 30 * 60 * 1000,
          })
        );
      } else {
        sessionStorage.removeItem(gameReturnKey);
      }
    } catch {
      /* The configured root is still a valid callback. */
    }
    return normalizeUrl(window.location.origin);
  }

  return APP_URL;
}
