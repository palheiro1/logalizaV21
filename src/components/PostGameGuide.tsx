import React from "react";
import { useTranslation } from "react-i18next";
import mapPreview from "../assets/comarcas-recorte.webp";
import "./PostGameGuide.css";

interface PostGameGuideProps {
  countryName: string;
  photoUrl: string | null;
  clueUrl?: string;
  isAudioDay: boolean;
}

export function PostGameGuide({
  countryName,
  photoUrl,
  clueUrl,
  isAudioDay,
}: PostGameGuideProps) {
  const { t } = useTranslation();
  const clueLabel = t(isAudioDay ? "postGame.recording" : "postGame.image");
  const mapLabel = t("postGame.map");
  return (
    <nav aria-label={t("postGame.resources")} className="post-game-links">
      {clueUrl && (
        <a
          href={clueUrl}
          aria-label={clueLabel}
          target="_blank"
          rel="noopener noreferrer"
        >
          {photoUrl && <img src={photoUrl} loading="lazy" alt="" />}
          <span>
            <strong>{clueLabel}</strong>
            <small>{countryName}</small>
          </span>
          <span aria-hidden="true">↗</span>
        </a>
      )}
      <a
        href="/maps/mapa-das-comarcas.html"
        aria-label={mapLabel}
        target="_blank"
        rel="noopener noreferrer"
      >
        <img src={mapPreview} loading="lazy" alt="" />
        <span>
          <strong>{mapLabel}</strong>
          <small>{t("postGame.mapHint")}</small>
        </span>
        <span aria-hidden="true">↗</span>
      </a>
    </nav>
  );
}
