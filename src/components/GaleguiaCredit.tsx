import React from "react";
import "./GaleguiaCredit.css";

type CreditPlacement = "diario" | "info" | "capa" | "resultado";

// Only fixed campaign labels leave the game, never the duel hash or answers.
export function galeguiaUrl(placement: CreditPlacement | "reto") {
  const daily = placement === "diario" || placement === "info";
  const campaign = daily ? "diario" : "as40";
  const content =
    placement === "reto" ? "resultado" : "assinatura_" + placement;
  const url = new URL("https://www.galeguia.app/agal/");
  url.search = new URLSearchParams({
    utm_source: "logaliza",
    utm_medium: "referral",
    utm_campaign: campaign,
    utm_content: content,
  }).toString();
  if (placement === "reto") url.hash = "reto";
  return url.href;
}

export function GaleguiaCredit({
  placement = "diario",
  offline = false,
}: {
  placement?: CreditPlacement;
  offline?: boolean;
}) {
  const credit = (
    <>
      Feito por <strong>Galeguia</strong>
    </>
  );
  return (
    <small className="galeguia-credit">
      {offline ? (
        credit
      ) : (
        <a
          href={galeguiaUrl(placement)}
          target="_blank"
          rel="noopener"
          referrerPolicy="origin"
        >
          {credit}
        </a>
      )}
    </small>
  );
}
