import { useEffect, useState } from "react";
import { DateTime } from "luxon";

// A result may be left open overnight or restored from a phone's back/forward cache.
export function useGalicianDay(active = true) {
  const [day, setDay] = useState(
    () => DateTime.now().setZone("Europe/Madrid").toISODate()!
  );
  useEffect(() => {
    if (!active) return;
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const now = DateTime.now().setZone("Europe/Madrid");
      setDay(now.toISODate()!);
      timer = window.setTimeout(
        refresh,
        now.endOf("day").toMillis() - now.toMillis() + 1
      );
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active]);
  return day;
}
