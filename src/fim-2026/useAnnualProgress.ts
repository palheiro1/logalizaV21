import { useCallback, useEffect, useRef, useState } from "react";
import { Progress, progressKey, readProgress, saveProgress } from "./storage";
import { accountGames, sameProgress, syncProgress } from "./progressSync";

type Status = "loading" | "saving" | "ready" | "offline" | "conflict";

// The parent is keyed by account. No async response may cross that boundary.
export function useAnnualProgress(userId?: string, enabled = true) {
  const [game, setGame] = useState(() => readProgress(userId));
  const [guest, setGuest] = useState(() => readProgress());
  const [status, setStatus] = useState<Status>(
    userId && enabled ? "loading" : "ready"
  );
  const [claiming, setClaiming] = useState(false);
  const process = useRef<(value?: Progress) => void>(() => {});
  const active = useRef(false);
  const changed = useCallback((value?: Progress) => process.current(value), []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    active.current = true;
    let running = false;
    let pending: Progress | undefined;
    let timer: number;
    let edited = false;
    const key = progressKey(userId);

    async function refresh(input?: Progress) {
      const next = input ?? readProgress(userId);
      if (cancelled) return;
      if (!userId) {
        setGame(next);
        return;
      }
      pending = next;
      edited = !!input;
      if (running) return;
      running = true;
      if (next.answers.length)
        setStatus((s) => (s === "loading" ? s : "saving"));
      const timeout = window.setTimeout(() => {
        if (!cancelled) setStatus("offline");
      }, 6000);
      try {
        while (pending && !cancelled) {
          const snapshot: Progress = pending;
          pending = undefined;
          const before = readProgress(userId);
          const direct = edited;
          edited = false;
          const result = await syncProgress(
            userId,
            snapshot,
            accountGames,
            direct
          );
          if (cancelled) return;
          const latest = readProgress(userId);
          // Prefer the newest local input over a slow network acknowledgement.
          if (!pending && !sameProgress(before, latest)) pending = latest;
          if (pending) {
            const queued = pending as Progress;
            if (sameProgress(result.game, snapshot)) {
              pending = { ...queued, revision: result.game.revision };
            }
            continue;
          }
          if (
            result.game.answers.length &&
            (!sameProgress(result.game, latest) ||
              result.game.revision !== latest.revision)
          ) {
            saveProgress(result.game, userId);
          }
          setGame(result.game);
          setStatus(result.conflict ? "conflict" : "ready");
        }
      } catch {
        if (!cancelled) {
          setStatus("offline");
          timer = window.setTimeout(() => refresh(), 30000);
        }
      } finally {
        window.clearTimeout(timeout);
        running = false;
      }
    }
    const resume = () => {
      if (!document.hidden) {
        window.clearTimeout(timer);
        void refresh();
      }
    };
    function storage(event: StorageEvent) {
      if (event.key === null || event.key === progressKey())
        setGuest(readProgress());
      if (event.key === null || event.key === key) resume();
    }
    process.current = (next) => {
      window.clearTimeout(timer);
      void refresh(next);
    };
    void refresh();
    window.addEventListener("online", resume);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("storage", storage);
    return () => {
      cancelled = true;
      active.current = false;
      window.clearTimeout(timer);
      window.removeEventListener("online", resume);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("storage", storage);
    };
  }, [enabled, userId]);

  async function claim() {
    if (
      !userId ||
      !enabled ||
      status !== "ready" ||
      claiming ||
      game.answers.length ||
      !guest.answers.length ||
      !sameProgress(guest, readProgress())
    )
      return;
    setClaiming(true);
    try {
      // Insert only. A game on another device always wins a race with import.
      const saved = await accountGames.write(userId, guest);
      if (!active.current) return;
      if (!saved) {
        changed();
        return;
      }
      saveProgress(saved, userId);
      setGame(saved);
      if (sameProgress(guest, readProgress())) {
        localStorage.removeItem(progressKey());
        setGuest(readProgress());
      }
    } catch {
      if (active.current) setStatus("offline");
    } finally {
      if (active.current) setClaiming(false);
    }
  }

  return { game, status, changed, guest, claim, claiming };
}
