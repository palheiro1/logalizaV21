import React, { useEffect, useRef } from "react";
import { canMeasure, recordAnnualEvent } from "../lib/gameAnalytics";
import { path, total } from "./storage";
import "./cover.css";

export function YearEndInvite({
  count,
  placement,
}: {
  count: number;
  placement: "start" | "end";
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const seen = useRef(false);
  const complete = count === total;
  const state = complete ? "completed" : count ? "resume" : "new";
  const start = placement === "start";
  const hidden = start && complete;

  useEffect(() => {
    if (
      !link.current ||
      hidden ||
      seen.current ||
      !canMeasure() ||
      !window.IntersectionObserver
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          seen.current ||
          !entry?.isIntersecting ||
          entry.intersectionRatio < 0.5 ||
          document.hidden
        )
          return;
        seen.current = true;
        recordAnnualEvent({ type: "fim_invite_view", placement, state });
        observer.disconnect();
      },
      { threshold: 0.5 }
    );
    observer.observe(link.current);
    return () => observer.disconnect();
  }, [hidden, placement, state]);

  if (hidden) return null;
  const action = complete
    ? "Ver resultado e desafiar"
    : count
    ? "Continuar"
    : "Jogar";
  const detail = count
    ? count + "/" + total + " respostas"
    : "Especial de 2026";
  return (
    <a
      className={"fim-banner fim-banner-" + placement}
      href={path + (complete ? "" : "?jogar=1")}
      ref={link}
      onClick={() =>
        recordAnnualEvent({ type: "fim_invite_click", placement, state })
      }
    >
      <img src="/fim-2026-mapa.jpg" alt="" />
      <span className="fim-banner-copy">
        <small>{detail}</small>
        <b>As 40 do ano</b>
        {!start && !complete && (
          <span>
            {count
              ? "A tua partida está guardada. Seguimos?"
              : "Quanto lembras das pistas deste ano? Desafia as tuas amizades."}
          </span>
        )}
      </span>
      <strong>
        {action} <span aria-hidden="true">→</span>
      </strong>
    </a>
  );
}
