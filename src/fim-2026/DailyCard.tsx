import React, { useEffect, useMemo, useState } from "react";
import { SettingsData } from "../hooks/useSettings";
import { getGlobalContentForDay, getImageRotation } from "../hooks/useTodays";
import { loadAllGuesses } from "../domain/guess";
import { calculateDailyScore } from "../domain/scoring";
import { readGameStorage } from "../domain/gameStorage";
import { dailyImagePath } from "../domain/countries";
import { AudioPilotPlayer } from "../components/AudioPilotPlayer";
import { statsService } from "../services/statsService";
import { DailyTeaser } from "./DailyTeaser";
import type { DuelOutcome } from "./rematch";
import { useGalicianDay } from "./useGalicianDay";

type Props = {
  userId?: string;
  outcome: DuelOutcome;
  settings: Pick<SettingsData, "noImageMode" | "rotationMode">;
};

function localScore(day: string, userId?: string) {
  try {
    return calculateDailyScore(loadAllGuesses(userId)[day] ?? [], false, false);
  } catch {
    return calculateDailyScore([], false, false);
  }
}

function mode(key: string, day: string, fallback: boolean, userId?: string) {
  try {
    return JSON.parse(readGameStorage(key, userId) ?? "{}")[day] ?? fallback;
  } catch {
    return fallback;
  }
}

export function DailyCard(props: Props) {
  const day = useGalicianDay();
  return <Clue key={day + (props.userId ?? "")} day={day} {...props} />;
}

function Clue({ day, userId, outcome, settings }: Props & { day: string }) {
  const [score, setScore] = useState(() => localScore(day, userId));
  const { country, imageNumber, audioSample } = useMemo(
    () => getGlobalContentForDay(day),
    [day]
  );
  const [broken, setBroken] = useState(false);
  const hidden =
    !audioSample && mode("hideImageMode", day, settings.noImageMode, userId);
  const rotated =
    !audioSample && mode("rotationMode", day, settings.rotationMode, userId);
  const { randomAngle, imageScale } = getImageRotation(day);

  useEffect(() => {
    let cancelled = false;
    function refresh() {
      const current = localScore(day, userId);
      setScore(current);
      if (!userId || current.completed) return;
      statsService
        .getDailyResultFromSupabase(userId, day)
        .then((result) => {
          if (
            cancelled ||
            result?.user_id !== userId ||
            result.game_date !== day
          )
            return;
          const remote = calculateDailyScore(result.guesses, false, false);
          if (remote.completed) setScore(remote);
        })
        .catch(() => {
          /* Online history is optional. */
        });
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [day, userId]);

  const photo = (
    <div className="fim-today-photo">
      <img
        src={
          broken
            ? "/images/comarcas/" + country.code.toLowerCase() + "/mapa.png"
            : dailyImagePath(country, imageNumber, audioSample ? "audio" : "photo")
        }
        alt="Pista visual da comarca de hoje"
        onError={() => setBroken(true)}
        style={
          rotated
            ? {
                transform:
                  "rotate(" + randomAngle + "deg) scale(" + imageScale + ")",
              }
            : undefined
        }
      />
    </div>
  );

  return (
    <DailyTeaser day={day} score={score} outcome={outcome}>
      {audioSample ? (
        <AudioPilotPlayer sample={audioSample} fallback={photo} />
      ) : hidden ? (
        <p>Ativache o modo sem imagem. A pista continua oculta.</p>
      ) : (
        photo
      )}
    </DailyTeaser>
  );
}
