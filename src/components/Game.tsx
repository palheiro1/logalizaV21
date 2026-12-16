import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { getCountryName, sanitizeCountryName, dailyImagePath } from "../domain/countries";
import { countries, srcImageFolder } from "../environment";
import { useMode } from "../hooks/useMode";
import { useNewsNotifications } from "../hooks/useNewsNotifications";
import { getDayString, useTodays } from "../hooks/useTodays";
import { CountryInput } from "./CountryInput";
import { Guesses } from "./Guesses";
import { Share } from "./Share";
import NewPhase from "./NewPhase";
import listagemLigazons from "../domain/listagemLigazons";
import { usePostGameGuide } from "../hooks/usePostGameGuide";
import { Twemoji } from "react-emoji-render";
import { toast } from "react-toastify";
import * as geolib from "geolib";
import { SettingsData } from "../hooks/useSettings";
import MapPhase from "./MapPhase";
import { useAuth } from "../contexts/AuthContext";
import { calculateDailyScore, MAX_TRY_COUNT } from "../domain/scoring";
import { recordGameGuess, recordBonus } from "../lib/gameAnalytics";
import { MonthlyLeaderboardEntry, statsService } from "../services/statsService";
import { BonusActions, MonthlyChampionshipSummary } from "./MonthlyChampionshipSummary";
import { PreviousMonthChampionshipScreen } from "./PreviousMonthChampionshipScreen";
import { DateTime } from "luxon";
import { AudioPilotPlayer } from "./AudioPilotPlayer";
import { AudioSampleReveal } from "./AudioSampleReveal";
import { PostGameGuide } from "./PostGameGuide";
import { MunicipalitiesPhase } from "./MunicipalitiesPhase";
import { gameStorageKey, readGameStorage } from "../domain/gameStorage";
import { getStatsData } from "../domain/stats";
import { recoverMissedChampionshipResults } from "../services/championshipRecovery";
import { DailyReturn, DailyWelcome } from "../fim-2026/Rematch";
import { dailyEntry, DailyEntry } from "../fim-2026/rematch";
import { useGalicianDay } from "../fim-2026/useGalicianDay";
import { YearEndInvite } from "../fim-2026/YearEndInvite";
import { useAnnualProgress } from "../fim-2026/useAnnualProgress";
import { edition } from "../fim-2026/storage";

interface GameProps {
  settingsData: SettingsData;
  updateSettings: (newSettings: Partial<SettingsData>) => void;
  onLoginClick?: () => void;
}

type BonusAttemptResult = "correct" | "wrong";

function getStoredBonusAttemptResult(key: string): BonusAttemptResult | null {
  const stored = localStorage.getItem(key);
  return stored === "correct" || stored === "wrong" ? stored : null;
}

function getDevelopmentPreviewDayShift(): number {
  if (!import.meta.env.DEV) {
    return 0;
  }

  const requestedShift = Number(
    new URLSearchParams(window.location.search).get("previewDay")
  );

  return Number.isInteger(requestedShift) && requestedShift >= 0 && requestedShift <= 7
    ? requestedShift
    : 0;
}

export function Game(props: GameProps) {
  const { user, loading } = useAuth();
  const entry = dailyEntry();
  const today = useGalicianDay(!!entry || import.meta.env.VITE_FIM_2026_INVITE === "1");
  const day = entry ? today : getDayString(props.settingsData.shiftDayCount + getDevelopmentPreviewDayShift());
  if (loading) return null;
  return <AccountGame key={`${user?.id ?? "guest"}:${day}`} {...props} dayString={day} entry={entry} />;
}

function AccountGame({
  settingsData, updateSettings, onLoginClick, dayString, entry,
}: GameProps & { dayString: string; entry: DailyEntry | null }) {
  const { t, i18n } = useTranslation();
  const { user, historyReady } = useAuth();
  const userId = user?.id;
  const storageKey = useCallback((key: string) => gameStorageKey(key, userId), [userId]);
  const gameDate = useMemo(
    () => DateTime.fromFormat(dayString, "yyyy-MM-dd"),
    [dayString]
  );
  const isFirstDayOfMonth = gameDate.day === 1;
  const previousMonthLabel = useMemo(
    () =>
      gameDate
        .minus({ months: 1 })
        .setLocale(i18n.resolvedLanguage)
        .toFormat("LLLL yyyy"),
    [gameDate, i18n.resolvedLanguage]
  );

  useNewsNotifications(dayString);

  const countryInputRef = useRef<HTMLInputElement>(null);

  const [
    todays,
    addGuess,
    randomImageNumber,
    randomAngle,
    imageScale,
    remoteDailyResult,
    audioSample,
  ] = useTodays(dayString);
  const { country, guesses } = todays;
  const isAudioDay = audioSample != null;
  const countryName = useMemo(
    () => (country ? getCountryName(i18n.resolvedLanguage, country) : ""),
    [country, i18n.resolvedLanguage]
  );
  const normalizedCountryName = sanitizeCountryName(countryName);

  const srcImage = country ? dailyImagePath(country, randomImageNumber) : null;
  const mapImage = country ? `/images/${srcImageFolder}/${country.code.toLowerCase()}/mapa.png` : null;

  const [currentGuess, setCurrentGuess] = useState("");
  const yearEnd = import.meta.env.VITE_FIM_2026_INVITE === "1" && !entry &&
    dayString.startsWith("2026-12-") && dayString === getDayString();
  // Leaving the special immediately after an answer can interrupt its request.
  // Flush any pending local game on arrival, even when the invitation is hidden.
  const resumeSync = entry?.kind === "special" && !!userId && (
    import.meta.env.VITE_FIM_2026_INVITE === "1" || import.meta.env.VITE_FIM_2026_RELEASE === "1"
  );
  const annual = useAnnualProgress(userId, yearEnd || resumeSync);
  const showAnnual = yearEnd && annual.status !== "loading";
  const { headingRef, finishRound } = usePostGameGuide();
  const [hideImageMode, setHideImageMode] = useMode("hideImageMode", dayString, settingsData.noImageMode, userId);
  const [rotationMode, setRotationMode] = useMode("rotationMode", dayString, settingsData.rotationMode, userId);

  const [guessedShield, setGuessedShield] = useState(() => {
    const stored = readGameStorage(`guessedShield-${dayString}`, userId);
    return stored ? JSON.parse(stored) : false;
  });
  const [guessedMap, setGuessedMap] = useState(() => {
    const stored = readGameStorage(`guessedMap-${dayString}`, userId);
    return stored ? JSON.parse(stored) : false;
  });
  const [guessedMunicipalities, setGuessedMunicipalities] = useState(() => {
    const stored = readGameStorage(`guessedMunicipalities-${dayString}`, userId);
    return stored ? JSON.parse(stored) : false;
  });
  const shieldAttemptStorageKey = storageKey(`shieldAttemptResult-${dayString}`);
  const municipalitiesAttemptStorageKey = storageKey(`municipalitiesAttemptResult-${dayString}`);
  const [shieldAttemptResult, setShieldAttemptResult] =
    useState<BonusAttemptResult | null>(() =>
      getStoredBonusAttemptResult(shieldAttemptStorageKey)
    );
  const [municipalitiesAttemptResult, setMunicipalitiesAttemptResult] =
    useState<BonusAttemptResult | null>(() =>
      getStoredBonusAttemptResult(municipalitiesAttemptStorageKey)
    );

  const [monthlyLeaderboard, setMonthlyLeaderboard] = useState<MonthlyLeaderboardEntry[]>([]);
  const [previousMonthLeaderboard, setPreviousMonthLeaderboard] = useState<MonthlyLeaderboardEntry[]>([]);
  const [previousMonthLoading, setPreviousMonthLoading] = useState(false);
  const [championshipLoading, setChampionshipLoading] = useState(false);
  const lastChampionshipSyncKey = useRef<string | null>(null);
  const pendingChampionshipSync = useRef<{
    key: string;
    promise: ReturnType<typeof statsService.syncDailyResultToSupabase>;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function recoverMissedResults() {
      if (!userId || edition === "review") {
        return;
      }

      const recoveredCount = await recoverMissedChampionshipResults(userId);
      if (cancelled || recoveredCount === 0) {
        return;
      }

      const leaderboard = await statsService.getMonthlyLeaderboard(
        dayString,
        100
      );
      if (!cancelled) {
        setMonthlyLeaderboard(leaderboard);
      }
    }

    recoverMissedResults();

    return () => {
      cancelled = true;
    };
  }, [dayString, userId]);

  useEffect(() => {
    const stored = readGameStorage(`guessedShield-${dayString}`, userId);
    setGuessedShield(stored ? JSON.parse(stored) : false);
    const storedMap = readGameStorage(`guessedMap-${dayString}`, userId);
    setGuessedMap(storedMap ? JSON.parse(storedMap) : false);
    const storedMunicipalities = readGameStorage(`guessedMunicipalities-${dayString}`, userId);
    setGuessedMunicipalities(
      storedMunicipalities ? JSON.parse(storedMunicipalities) : false
    );
    setShieldAttemptResult(getStoredBonusAttemptResult(shieldAttemptStorageKey));
    setMunicipalitiesAttemptResult(
      getStoredBonusAttemptResult(municipalitiesAttemptStorageKey)
    );
  }, [dayString]);

  useEffect(() => {
    localStorage.setItem(storageKey(`guessedShield-${dayString}`), JSON.stringify(guessedShield));
  }, [guessedShield, dayString]);
  
  // Persist guessedMap in localStorage
  useEffect(() => {
    localStorage.setItem(storageKey(`guessedMap-${dayString}`), JSON.stringify(guessedMap));
  }, [guessedMap, dayString]);

  useEffect(() => {
    localStorage.setItem(storageKey(`guessedMunicipalities-${dayString}`),
      JSON.stringify(guessedMunicipalities)
    );
  }, [guessedMunicipalities, dayString]);

  useEffect(() => {
    if (shieldAttemptResult) {
      localStorage.setItem(shieldAttemptStorageKey, shieldAttemptResult);
    } else {
      localStorage.removeItem(shieldAttemptStorageKey);
    }
  }, [shieldAttemptResult, shieldAttemptStorageKey]);

  useEffect(() => {
    if (municipalitiesAttemptResult) {
      localStorage.setItem(
        municipalitiesAttemptStorageKey,
        municipalitiesAttemptResult
      );
    } else {
      localStorage.removeItem(municipalitiesAttemptStorageKey);
    }
  }, [municipalitiesAttemptResult, municipalitiesAttemptStorageKey]);

  useEffect(() => {
    if (guessedShield && shieldAttemptResult !== "correct") {
      setShieldAttemptResult("correct");
    }
  }, [guessedShield, shieldAttemptResult]);

  useEffect(() => {
    if (
      guessedMunicipalities &&
      municipalitiesAttemptResult !== "correct"
    ) {
      setMunicipalitiesAttemptResult("correct");
    }
  }, [guessedMunicipalities, municipalitiesAttemptResult]);

  useEffect(() => {
    let cancelled = false;

    async function fetchPreviousMonthLeaderboard() {
      if (!isFirstDayOfMonth) {
        setPreviousMonthLeaderboard([]);
        setPreviousMonthLoading(false);
        return;
      }

      setPreviousMonthLoading(true);
      const leaderboard = await statsService.getPreviousMonthlyLeaderboard(dayString);
      if (!cancelled) {
        setPreviousMonthLeaderboard(leaderboard);
        setPreviousMonthLoading(false);
      }
    }

    fetchPreviousMonthLeaderboard();

    return () => {
      cancelled = true;
    };
  }, [dayString, isFirstDayOfMonth]);

  const [showNewPhase, setShowNewPhase] = useState(false);
  const [hasParticipatedInNewPhase, setHasParticipatedInNewPhase] = useState(() => {
    const storedValue = readGameStorage(`hasParticipatedInNewPhase-${dayString}`, userId);
    return storedValue ? JSON.parse(storedValue) : false;
  });

  const [showMapPhase, setShowMapPhase] = useState(false);
  const [hasParticipatedInMapPhase, setHasParticipatedInMapPhase] = useState(() => {
    const storedValue = readGameStorage(`hasParticipatedInMapPhase-${dayString}`, userId);
    return storedValue ? JSON.parse(storedValue) : false;
  });
  const [showMunicipalitiesPhase, setShowMunicipalitiesPhase] = useState(false);

  useEffect(() => {
    const storedShieldAttempt = readGameStorage(`hasParticipatedInNewPhase-${dayString}`, userId);
    setHasParticipatedInNewPhase(storedShieldAttempt ? JSON.parse(storedShieldAttempt) : false);
    const storedMapAttempt = readGameStorage(`hasParticipatedInMapPhase-${dayString}`, userId);
    setHasParticipatedInMapPhase(storedMapAttempt ? JSON.parse(storedMapAttempt) : false);
  }, [dayString]);

  useEffect(() => {
    if (!remoteDailyResult || remoteDailyResult.user_id !== userId || remoteDailyResult.game_date !== dayString) {
      return;
    }

    setGuessedShield(remoteDailyResult.shield_bonus);
    setGuessedMap(remoteDailyResult.map_bonus);
    setGuessedMunicipalities(remoteDailyResult.municipalities_bonus);

    if (remoteDailyResult.shield_bonus) {
      setHasParticipatedInNewPhase(true);
      setShieldAttemptResult("correct");
    }

    if (remoteDailyResult.map_bonus) {
      setHasParticipatedInMapPhase(true);
    }

    if (remoteDailyResult.municipalities_bonus) {
      setMunicipalitiesAttemptResult("correct");
    }
  }, [dayString, remoteDailyResult]);

  const dailyScore = useMemo(
    () =>
      calculateDailyScore(
        guesses,
        guessedShield,
        guessedMap,
        guessedMunicipalities
      ),
    [guesses, guessedShield, guessedMap, guessedMunicipalities]
  );
  const gameEnded = dailyScore.completed;
  const shieldBonusAttempted =
    shieldAttemptResult != null || (hasParticipatedInNewPhase && guessedShield);

  useEffect(() => {
    let cancelled = false;

    async function syncChampionshipResult() {
      if (edition === "review" || !gameEnded || guesses.length === 0) {
        return;
      }

      setChampionshipLoading(true);

      if (!userId) {
        try {
          const leaderboard = await statsService.getMonthlyLeaderboard(dayString, 100);
          if (!cancelled) {
            setMonthlyLeaderboard(leaderboard);
          }
        } finally {
          if (!cancelled) {
            setChampionshipLoading(false);
          }
        }
        return;
      }

      const syncKey = [
        userId,
        dayString,
        guesses.length,
        dailyScore.mainScore,
        dailyScore.bonusScore,
        dailyScore.totalScore,
        guessedShield ? 1 : 0,
        guessedMap ? 1 : 0,
        guessedMunicipalities ? 1 : 0,
      ].join(":");

      if (lastChampionshipSyncKey.current === syncKey) {
        try {
          const leaderboard = await statsService.getMonthlyLeaderboard(dayString, 100);
          if (!cancelled) {
            setMonthlyLeaderboard(leaderboard);
          }
        } finally {
          if (!cancelled) {
            setChampionshipLoading(false);
          }
        }
        return;
      }

      const syncPromise =
        pendingChampionshipSync.current?.key === syncKey
          ? pendingChampionshipSync.current.promise
          : statsService.syncDailyResultToSupabase(
              userId,
              dayString,
              guesses,
              guessedShield,
              guessedMap,
              guessedMunicipalities
            );

      if (pendingChampionshipSync.current?.key !== syncKey) {
        pendingChampionshipSync.current = {
          key: syncKey,
          promise: syncPromise,
        };
      }

      try {
        const syncedResult = await syncPromise;
        if (syncedResult) {
          lastChampionshipSyncKey.current = syncKey;
          if (!cancelled && syncedResult.shield_bonus && !guessedShield) {
            setGuessedShield(true);
          }
          if (!cancelled && syncedResult.map_bonus && !guessedMap) {
            setGuessedMap(true);
          }
          if (
            !cancelled &&
            syncedResult.municipalities_bonus &&
            !guessedMunicipalities
          ) {
            setGuessedMunicipalities(true);
          }
        }

        if (cancelled) {
          return;
        }
        if (syncedResult && historyReady) {
          await statsService.syncStatsToSupabase(userId, getStatsData(userId));
        }
        if (cancelled) return;

        const leaderboard = await statsService.getMonthlyLeaderboard(dayString, 100);
        if (!cancelled) {
          setMonthlyLeaderboard(leaderboard);
        }
      } finally {
        if (pendingChampionshipSync.current?.key === syncKey) {
          pendingChampionshipSync.current = null;
        }
        if (!cancelled) {
          setChampionshipLoading(false);
        }
      }
    }

    syncChampionshipResult();

    return () => {
      cancelled = true;
    };
  }, [
    dailyScore.bonusScore,
    dailyScore.mainScore,
    dailyScore.totalScore,
    dayString,
    gameEnded,
    guessedMap,
    guessedMunicipalities,
    guessedShield,
    guesses,
    historyReady,
    userId,
  ]);

  useEffect(() => {
    if (!userId) {
      setChampionshipLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    localStorage.setItem(storageKey(`hasParticipatedInNewPhase-${dayString}`), JSON.stringify(hasParticipatedInNewPhase));
  }, [hasParticipatedInNewPhase, dayString]);

  useEffect(() => {
    localStorage.setItem(storageKey(`hasParticipatedInMapPhase-${dayString}`), JSON.stringify(hasParticipatedInMapPhase));
  }, [hasParticipatedInMapPhase, dayString]);

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (country == null || dailyScore.completed) {
        return;
      }

      const guessedCountry = countries.find(
        (country) =>
          sanitizeCountryName(
            getCountryName(i18n.resolvedLanguage, country)
          ) === sanitizeCountryName(currentGuess)
      );

      if (guessedCountry == null) {
        toast.error(t("unknownCountry"));
        return;
      }

      const newGuess = {
        name: currentGuess,
        distance: geolib.getDistance(guessedCountry, country),
        direction: geolib.getCompassDirection(
          guessedCountry,
          country,
          (origin, dest) =>
            Math.round(geolib.getRhumbLineBearing(origin, dest) / 45) * 45
        ),
      };

      const attempt = guesses.length + 1;
      const won = newGuess.distance === 0;
      addGuess(newGuess);
      void recordGameGuess("daily", dayString, attempt, won);
      setCurrentGuess("");

      if (won || attempt === MAX_TRY_COUNT) {
        finishRound(won ? "win" : "loss");
      }
    },
    [addGuess, country, currentGuess, dailyScore.completed, dayString, finishRound, guesses.length, i18n.resolvedLanguage, t]
  );

  const handleMapPhaseTransition = () => {
    setShowNewPhase(false);
    setShowMapPhase(true);
  };

  const handleMapPhaseEnd = () => {
    setShowMapPhase(false);
  };

  const handleMunicipalitiesPhaseEnd = () => {
    setShowMunicipalitiesPhase(false);
  };

  const handleShieldGuess = (correct: boolean) => {
    recordBonus(dayString, "shield", correct);
    setHasParticipatedInNewPhase(true);
    setShieldAttemptResult(correct ? "correct" : "wrong");
    if (correct) {
      setGuessedShield(true);
      toast.success(t("Parabéns, hoje ganhache o bónus!"));
    }
  };

  const handleMapGuess = (correct: boolean) => {
    recordBonus(dayString, "map", correct);
    setHasParticipatedInMapPhase(true);
    if (correct) {
      setGuessedMap(true);
      toast.success(t("Parabéns, mapa correto!"));
    }
  };

  const handleMunicipalitiesGuess = (correct: boolean) => {
    recordBonus(dayString, "municipalities", correct);
    setMunicipalitiesAttemptResult(correct ? "correct" : "wrong");
    if (correct) {
      setGuessedMunicipalities(true);
      toast.success(t("municipalitiesBonus.correct"));
    }
  };

  const resultLabel = dailyScore.won
    ? t("postGame.won", { attempt: dailyScore.triesCount })
    : t("postGame.lost");
  const resultHeading = (
    <h2
      ref={headingRef}
      tabIndex={-1}
      className={`flex items-center gap-3 rounded-lg border-l-4 px-4 py-3 focus:outline-none ${
        dailyScore.won
          ? "border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-50"
          : "border-amber-700 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50"
      }`}
    >
      <span aria-hidden="true" className="text-2xl font-bold">{dailyScore.won ? "✓" : "×"}</span>
      <span>
        <span className="block text-sm font-semibold">{resultLabel}</span>{" "}
        <span className="block text-xl font-bold">{countryName}</span>
      </span>
    </h2>
  );
  const resultGuide = (
    <PostGameGuide
      countryName={countryName}
      photoUrl={srcImage}
      clueUrl={
        audioSample
          ? audioSample.recordUrl
          : listagemLigazons[normalizedCountryName]?.[randomImageNumber]
      }
      isAudioDay={isAudioDay}
    />
  );

  return (
    <div className="flex-grow flex flex-col mx-2">
      { !showNewPhase && !showMapPhase && !showMunicipalitiesPhase ? (
        <>
          {isFirstDayOfMonth && (
            <PreviousMonthChampionshipScreen
              leaderboard={previousMonthLeaderboard}
              currentUserId={userId}
              loading={previousMonthLoading}
              monthLabel={previousMonthLabel}
              onLoginClick={onLoginClick}
            />
          )}
          {showAnnual && !gameEnded && <YearEndInvite placement="start" count={annual.game.answers.length} />}
          {entry && !gameEnded && <DailyWelcome entry={entry} day={dayString} />}
          {!isAudioDay && hideImageMode && !gameEnded && (
            <button
              className="font-bold border-2 p-1 rounded uppercase my-2 hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-slate-800 dark:active:bg-slate-700"
              type="button"
              onClick={() => setHideImageMode(false)}
            >
              <Twemoji text={t("showCountry") || ""} options={{ className: "inline-block" }} />
            </button>
          )}
          <div className="flex my-1">
            {audioSample ? (
              <div className="w-full">
                <AudioPilotPlayer
                  sample={audioSample}
                  fallback={srcImage ? (
                    <img
                      className="pointer-events-none mx-auto h-auto w-full"
                      alt="Pista visual alternativa da comarca"
                      src={srcImage}
                    />
                  ) : undefined}
                />
              </div>
            ) : srcImage && mapImage ? (
              <img
                className={`pointer-events-none w-full h-auto m-auto transition-transform duration-700 ease-in ${hideImageMode && !gameEnded ? "hidden" : ""}`}
                alt="country to guess"
                src={srcImage}
                onError={({ currentTarget }) => {
                  currentTarget.onerror = null;
                  currentTarget.src = mapImage;
                }}
                style={
                  rotationMode && !gameEnded
                    ? {
                        transform: `rotate(${randomAngle}deg) scale(${imageScale})`,
                      }
                    : {}
                }
              />
            ) : null}
          </div>
          {!isAudioDay && rotationMode && !hideImageMode && !gameEnded && (
            <button
              className="font-bold rounded p-1 border-2 uppercase mb-2 hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-slate-800 dark:active:bg-slate-700"
              type="button"
              onClick={() => setRotationMode(false)}
            >
              <Twemoji text={t("cancelRotation") || ""} options={{ className: "inline-block" }} />
            </button>
          )}
          <Guesses
            targetCountry={country}
            rowCount={MAX_TRY_COUNT}
            guesses={guesses}
            countryInputRef={countryInputRef}
            settingsData={settingsData}
          />
          <div className="my-2">
            {gameEnded && country ? (
              <>
                {audioSample ? (
                  <AudioSampleReveal
                    sample={audioSample}
                    countryName={countryName}
                    won={dailyScore.won}
                    heading={resultHeading}
                  />
                ) : resultHeading}
                <BonusActions
                  score={dailyScore}
                  canPlayShieldBonus={dailyScore.won && !shieldBonusAttempted}
                  canPlayMapBonus={
                    dailyScore.won &&
                    shieldBonusAttempted &&
                    !hasParticipatedInMapPhase
                  }
                  canPlayMunicipalitiesBonus={
                    municipalitiesAttemptResult == null
                  }
                  onPlayShieldBonus={() => setShowNewPhase(true)}
                  onPlayMapBonus={() => setShowMapPhase(true)}
                  onPlayMunicipalitiesBonus={() =>
                    setShowMunicipalitiesPhase(true)
                  }
                />
                {entry && <DailyReturn entry={entry} day={dayString} score={dailyScore} />}
                {showAnnual && <YearEndInvite placement="end" count={annual.game.answers.length} />}
                <MonthlyChampionshipSummary
                  score={dailyScore}
                  leaderboard={monthlyLeaderboard}
                  currentUserId={userId}
                  loading={championshipLoading}
                  onLoginClick={onLoginClick}
                />
                <Share
                  guesses={guesses}
                  dayString={dayString}
                  settingsData={settingsData}
                  hideImageMode={hideImageMode}
                  rotationMode={rotationMode}
                  guessedShield={guessedShield}
                  guessedMap={guessedMap} // NEW prop passed to Share
                  guessedMunicipalities={guessedMunicipalities}
                  dailyScore={dailyScore}
                  audioMode={isAudioDay}
                />
                {resultGuide}
              </>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="flex flex-col">
                  <CountryInput
                    inputRef={countryInputRef}
                    currentGuess={currentGuess}
                    setCurrentGuess={setCurrentGuess}
                  />
                  <button
                    className="rounded font-bold p-1 flex items-center justify-center border-2 uppercase my-0.5 hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-slate-800 dark:active:bg-slate-700"
                    type="submit"
                  >
                    <Twemoji text="🌍" options={{ className: "inline-block" }} /> 
                    <span className="ml-1">{t("guess")}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      ) : showNewPhase ? (
        country && (
          <NewPhase
            correctCountry={country.code}
            dayString={dayString}
            onGuessResult={handleShieldGuess}
            onPhaseEnd={handleMapPhaseTransition}
          />
        )
      ) : showMapPhase ? (
        country && (
          <MapPhase
            correctCountry={country.code}
            dayString={dayString}
            onPhaseEnd={handleMapPhaseEnd}
            onMapGuessResult={handleMapGuess}
          />
        )
      ) : showMunicipalitiesPhase ? (
        country && (
          <MunicipalitiesPhase
            correctCountry={country.code}
            dayString={dayString}
            onGuessResult={handleMunicipalitiesGuess}
            onPhaseEnd={handleMunicipalitiesPhaseEnd}
          />
        )
      ) : null }
    </div>
  );
}
