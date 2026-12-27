import React, { useEffect, useRef, useState } from "react";
import { BrandWordmark } from "../components/BrandWordmark";
import { GaleguiaCredit } from "../components/GaleguiaCredit";
import { decodeDuel, Rival, score, nickname as cleanName } from "./duel";
import { images } from "./images";
import { questions } from "./questions";
import {
  Progress,
  progressKey,
  readProgress,
  saveProgress,
  total,
} from "./storage";
import { Result } from "./Result";
import { dateLabel, memoryFor } from "./archive";
import type { AnnualEvent } from "../lib/gameAnalytics";
import type { DuelOutcome } from "./rematch";

type Props = {
  hash: string;
  userId?: string;
  autoStart?: boolean;
  offline?: boolean;
  profileName?: string;
  accountButton?: React.ReactNode;
  accountNotice?: React.ReactNode;
  preferences?: React.ReactNode;
  synced?: Progress;
  onProgress?: (next: Progress) => void;
  onEvent?: (event: AnnualEvent) => void;
  example?: Progress & { question?: number };
  renderDaily?: (outcome: DuelOutcome) => React.ReactNode;
};
type Screen = "intro" | "play" | "result" | "review";

export function Quiz({
  hash,
  userId,
  autoStart,
  offline = false,
  accountButton,
  accountNotice,
  profileName,
  preferences,
  synced,
  onProgress,
  onEvent,
  example,
  renderDaily,
}: Props) {
  const [game, setGame] = useState(
    () => example ?? synced ?? readProgress(userId)
  );
  const [saved, setSaved] = useState(true);
  const incoming = hash.startsWith("#reto=") ? hash.slice(6) : undefined;
  const invitation = decodeDuel(incoming);
  const invalid = incoming !== undefined && !invitation;
  const [screen, setScreen] = useState<Screen>(() => {
    if (example?.question) return "review";
    if (game.answers.length === total) return "result";
    return autoStart && !hash ? "play" : "intro";
  });
  const [review, setReview] = useState((example?.question ?? 1) - 1);
  const [editedName, setNickname] = useState<string>();
  const nickname = editedName ?? game.name ?? cleanName(profileName ?? "");
  const count = game.answers.length;
  const opened = useRef(false);
  useEffect(() => {
    if (!example && invitation && !opened.current) {
      opened.current = true;
      onEvent?.({ type: "fim_challenge_open", completed: count === total });
    }
  }, [invitation, example, onEvent, count]);

  useEffect(() => {
    if (example || !synced) return;
    setGame(synced);
    if (synced.answers.length === total) {
      setScreen((current) =>
        current === "review" || (current === "play" && synced.revealed)
          ? current
          : "result"
      );
    } else {
      setScreen((current) =>
        current === "result" || current === "review" ? "intro" : current
      );
    }
  }, [synced, example]);

  useEffect(() => {
    if (!onEvent || example || screen !== "play" || !count || count >= total)
      return;
    let sent = false;
    function pause() {
      if (!sent)
        onEvent?.({
          type: "fim_pause",
          question: count + (game.revealed ? 0 : 1),
        });
      sent = true;
    }
    const visibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [onEvent, count, screen, example, game.revealed]);
  const rival = invitation ?? (offline ? null : decodeDuel(game.rival));
  const isReview = screen === "review";
  const index = isReview
    ? review
    : Math.min(total - 1, game.answers.length - (game.revealed ? 1 : 0));
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (screen !== "intro") heading.current?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [index, screen]);

  useEffect(() => {
    if (example || synced) return;
    function restore(event: StorageEvent | PageTransitionEvent) {
      if ("key" in event && event.key !== progressKey(userId)) return;
      const latest = readProgress(userId);
      if (latest.answers.length <= game.answers.length) return;
      setGame(latest);
      if (latest.answers.length === total) setScreen("result");
    }
    window.addEventListener("storage", restore);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("storage", restore);
      window.removeEventListener("pageshow", restore);
    };
  }, [userId, game.answers.length, example, synced]);

  function update(next: Progress) {
    if (example) {
      setGame(next);
      return;
    }
    // A tab restored from the back/forward cache must not erase later answers.
    const current = readProgress(userId);
    if (
      current.answers.length > game.answers.length ||
      (current.answers.length === game.answers.length &&
        current.answers.some((a, i) => a !== game.answers[i]))
    ) {
      setGame(current);
      if (current.answers.length === total) setScreen("result");
      return;
    }
    setSaved(saveProgress(next, userId));
    setGame(next);
    onProgress?.(next);
    if (next.answers.length !== game.answers.length) {
      if (next.answers.length === 1)
        onEvent?.({ type: "fim_start", duel: !!rival });
      if (next.answers.length === total)
        onEvent?.({
          type: "fim_complete",
          duel: !!rival,
          score: score(next.answers),
        });
    }
  }

  function start() {
    setScreen("play");
    if (invitation) {
      if (game.rival !== incoming)
        onEvent?.({ type: "fim_challenge_accept", completed: false });
      update({ ...game, rival: incoming });
    }
  }

  function next() {
    if (isReview) {
      if (index + 1 === total) setScreen("result");
      else setReview(index + 1);
    } else {
      update({ ...game, revealed: false });
      if (game.answers.length === total) setScreen("result");
    }
  }

  return (
    <main
      className="fim-cover fim-game"
      onClickCapture={(event) => {
        const link = (event.target as Element).closest("a");
        if (link?.closest(".galeguia-credit")) {
          onEvent?.({
            type: "fim_galeguia_click",
            placement: screen === "intro" ? "credit_intro" : "credit_result",
          });
        } else if (link?.getAttribute("href")?.startsWith("/?de=fim-2026")) {
          onEvent?.({
            type: "fim_daily_click",
            placement: link.closest("header") ? "header" : "result",
          });
        }
      }}
    >
      <div className="fim-shell">
        <header className="fim-header">
          {offline ? (
            <div>
              <BrandWordmark />
            </div>
          ) : (
            <a href="/?de=fim-2026" aria-label="Voltar ao Logaliza">
              <BrandWordmark />
            </a>
          )}
          {accountButton}
          {isReview ? (
            <button onClick={() => setScreen("result")}>
              Ver resultado <span aria-hidden="true">×</span>
            </button>
          ) : (
            !offline && (
              <a href="/?de=fim-2026">
                {screen === "intro"
                  ? "Conhece o Logaliza"
                  : screen === "play" && saved
                  ? "Sair e guardar"
                  : "Jogo diário"}{" "}
                <span aria-hidden="true">↗</span>
              </a>
            )
          )}
        </header>
        {accountNotice}

        {example && (
          <p className="fim-demo">
            Resultado de exemplo · <a href="/fim-2026/">Ir à minha partida</a>
          </p>
        )}
        {invalid && (
          <p className="fim-notice" role="alert">
            A ligaçom do desafio nom é válida. Pede que cha enviem de novo. A
            tua partida continua disponível.
          </p>
        )}
        {!saved && (
          <p className="fim-notice" role="alert">
            Nom puidemos guardar a partida. Se saíres agora, podes perder o
            progresso.
          </p>
        )}

        {screen === "intro" ? (
          <section className="fim-card">
            <CoverMap />
            <div className="fim-intro">
              <p className="fim-kicker">Especial de fim de ano · 2026</p>
              <h1>As 40 do ano</h1>
              {rival && (
                <p className="fim-challenger">
                  <bdi>{rival.name}</bdi> desafia-te!
                </p>
              )}
              {game.answers.length === 0 && (
                <p>
                  Cada dia, dúzias de pessoas tentam adivinhar umha comarca da
                  Galiza a partir dumha fotografia ou dum áudio no Logaliza.
                </p>
              )}
              {rival ? (
                <p>
                  Quem acerta mais das 40? Depois de cada pergunta verás o que
                  respondeu <bdi>{rival.name}</bdi> e como vai o duelo.
                </p>
              ) : (
                game.answers.length === 0 && (
                  <p>
                    Reunimos 40 perguntas inspiradas nas pistas de 2026.{" "}
                    <strong>Quanto sabes da Galiza?</strong>
                  </p>
                )
              )}
              {game.answers.length > 0 && (
                <p>
                  Já respondiche a {game.answers.length} de {total}. Mantês as
                  tuas respostas.
                </p>
              )}
              <button className="fim-action" onClick={start}>
                {game.answers.length
                  ? "Continuar a partida"
                  : rival
                  ? "Aceitar o desafio"
                  : "Começar a jogar"}{" "}
                <span aria-hidden="true">→</span>
              </button>
              <small>Umha só partida · Sem limite de tempo</small>
            </div>
          </section>
        ) : screen === "result" ? (
          <Result
            heading={heading}
            answers={game.answers}
            rival={rival}
            name={nickname}
            offline={offline}
            renderDaily={renderDaily}
            setName={setNickname}
            onEvent={onEvent}
            rememberName={(name) => update({ ...game, name })}
            onReview={(i) => {
              setReview(i);
              setScreen("review");
            }}
          />
        ) : (
          <QuestionView
            key={index}
            index={index}
            userId={userId}
            answers={game.answers}
            rival={rival}
            heading={heading}
            review={isReview}
            next={next}
            previous={() => setReview(index - 1)}
            pick={(choice) => {
              if (game.revealed || isReview || game.answers.length >= total)
                return;
              update({
                ...game,
                answers: [...game.answers, choice],
                revealed: true,
              });
            }}
          />
        )}
        <footer className="fim-foot">
          Logaliza <span aria-hidden="true">✦</span> Fim de ano 2026
          <ImageCredits />
          {(screen === "intro" || screen === "result") && (
            <GaleguiaCredit
              placement={screen === "intro" ? "capa" : "resultado"}
              offline={offline}
            />
          )}
        </footer>
        {preferences}
      </div>
    </main>
  );
}

function Magnifier() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="M15 15l6 6M7 10h6m-3-3v6" />
    </svg>
  );
}

function CoverMap() {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const src = "/fim-2026-mapa.jpg";
  const alt = "Mapa ilustrado das comarcas da Galiza";
  function enlarge() {
    dialog.current?.showModal();
    const area = frame.current;
    if (area) {
      area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2;
      area.scrollTop = (area.scrollHeight - area.clientHeight) / 2;
    }
  }
  return (
    <>
      <button
        className="fim-map-open"
        aria-label="Ampliar mapa da Galiza"
        onClick={enlarge}
      >
        <img className="fim-illustration" src={src} alt={alt} />
        <span className="fim-zoom">
          <Magnifier />
        </span>
      </button>
      <dialog
        ref={dialog}
        className="fim-map-view"
        aria-label="Mapa ampliado"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <div
          ref={frame}
          tabIndex={0}
          role="region"
          aria-label="Explorar o mapa"
        >
          <img src={src} width="1506" height="1088" alt={alt} />
        </div>
        <button
          className="fim-close"
          aria-label="Fechar mapa"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
      </dialog>
    </>
  );
}

function ImageCredits() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="fim-sources"
        onClick={() => dialog.current?.showModal()}
      >
        Créditos
      </button>
      <dialog
        ref={dialog}
        className="fim-credits"
        aria-labelledby="fim-credits-title"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <div>
          <h2 id="fim-credits-title">Créditos das imagens</h2>
          <button
            className="fim-close"
            aria-label="Fechar créditos"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <p>Arquivo do Logaliza e imagens de Wikimedia Commons.</p>
          <ul>
            {images.map(
              ({ credit }, i) =>
                credit && (
                  <li key={i}>
                    <b>{i + 1}</b>
                    <a href={credit.page} target="_blank" rel="noreferrer">
                      {credit.author}
                    </a>
                    <a
                      href={credit.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {credit.license}
                    </a>
                  </li>
                )
            )}
          </ul>
        </div>
      </dialog>
    </>
  );
}

function Photo({ index, revealed }: { index: number; revealed: boolean }) {
  const picture = images[index];
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  const essential = index === 30 || index === 31;
  // The headpieces of the Felos would give the answer away.
  const hideMask = index === 1 && !revealed;
  if (failed)
    return (
      <div className="fim-no-photo" role="status">
        <p>{essential ? picture.alt : "Nom se puido carregar a imagem."}</p>
        <button
          onClick={() => {
            setRetry(retry + 1);
            setFailed(false);
          }}
        >
          Tentar de novo
        </button>
      </div>
    );
  const src = picture.src + (retry ? "?retry=" + retry : "");
  return (
    <figure className={"fim-photo" + (picture.contain ? " fim-contain" : "")}>
      <img
        src={src}
        alt={picture.alt}
        onError={() => setFailed(true)}
        style={{
          objectPosition: index === 1 && revealed ? "50% 0%" : picture.position,
        }}
      />
      {picture.caption && <figcaption>{picture.caption}</figcaption>}
      {!hideMask && (
        <>
          <button
            className="fim-zoom"
            aria-label="Ampliar imagem"
            onClick={() => zoom.current?.showModal()}
          >
            <Magnifier />
          </button>
          <dialog
            ref={zoom}
            aria-label="Imagem ampliada"
            onClick={() => zoom.current?.close()}
          >
            <img src={src} alt={picture.alt} />
            <button className="fim-close" aria-label="Fechar imagem">
              ×
            </button>
          </dialog>
        </>
      )}
    </figure>
  );
}

type QuestionProps = {
  index: number;
  userId?: string;
  answers: number[];
  rival: Rival | null;
  review: boolean;
  heading: React.RefObject<HTMLHeadingElement>;
  pick: (choice: number) => void;
  next: () => void;
  previous: () => void;
};

function QuestionView({
  index,
  userId,
  answers,
  rival,
  heading,
  review,
  pick,
  next,
  previous,
}: QuestionProps) {
  const question = questions[index];
  const longWord = question.options.some((text) => /\S{14}/.test(text));
  const own = answers[index];
  const revealed = own !== undefined;
  const count = index + Number(revealed);
  const other = revealed ? rival?.answers[index] : undefined;
  const letters = "ABCD";
  const points = score(answers, count);
  const opponentPoints = rival ? score(rival.answers, count) : 0;
  const right = own === question.correct;
  const nextButton = useRef<HTMLButtonElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const memory = revealed ? memoryFor(index + 1, userId) : null;
  useEffect(() => {
    if (revealed && !review) {
      nextButton.current?.focus({ preventScroll: true });
      note.current?.scrollIntoView?.({ block: "nearest" });
      const following = images[index + 1];
      if (following) new Image().src = following.src;
    }
  }, [revealed, review, index]);

  return (
    <div className="fim-round">
      <div className="fim-track">
        <h1 ref={heading} tabIndex={-1}>
          {review ? "Revisom" : "Pergunta"} <strong>{index + 1}</strong> de{" "}
          {total}
        </h1>
        <div className="fim-score" aria-live="polite" aria-atomic="true">
          {rival ? (
            <>
              <span>Ti</span>
              <strong>{points}</strong>
              <span>–</span>
              <strong>{opponentPoints}</strong>
              <bdi>{rival.name}</bdi>
            </>
          ) : (
            <strong>
              {points} {points === 1 ? "acerto" : "acertos"}
            </strong>
          )}
        </div>
      </div>
      <div className="fim-progress" aria-hidden="true">
        <div style={{ width: (count / total) * 100 + "%" }} />
      </div>

      <section className="fim-card">
        <Photo index={index} revealed={revealed} />
        <div className="fim-body">
          {question.context && (
            <p className="fim-context">{question.context}</p>
          )}
          <h2>{question.prompt}</h2>
          <div
            className={
              "fim-choices" +
              (question.options.some((o) => o.length > 28) ? " fim-long" : "") +
              (longWord ? " fim-wide-word" : "")
            }
          >
            {question.options.map((option, i) => {
              const correct = revealed && i === question.correct;
              const wrong = !correct && (i === own || i === other);
              return (
                <button
                  key={i}
                  disabled={revealed}
                  onClick={() => pick(i)}
                  className={correct ? "fim-right" : wrong ? "fim-wrong" : ""}
                >
                  <span className="fim-letter">{letters[i]}</span>{" "}
                  <span className="fim-option">
                    {option}
                    {(i === own || i === other) && (
                      <small>
                        {i === own && "Ti"}
                        {i === own && i === other && " · "}
                        {i === other && <bdi>{rival?.name}</bdi>}
                      </small>
                    )}
                  </span>
                  {(correct || wrong) && (
                    <span
                      className="fim-mark"
                      aria-label={correct ? "Correta" : "Incorreta"}
                    >
                      {correct ? "✓" : "×"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {revealed && (
            <div className="fim-explanation" ref={note} id="fim-explanation">
              <p>{question.explanation}</p>
              {memory && (
                <p className="fim-memory">
                  <time dateTime={memory.day}>{dateLabel(memory.day)}</time>
                  {" · "}Pista do Logaliza · <strong>{memory.comarca}</strong>
                  {memory.tries && (
                    <span>
                      Naquele dia acertache à {memory.tries}.ª tentativa!
                    </span>
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {revealed && (
        <div className="fim-feedback">
          {review && index > 0 ? (
            <button className="fim-previous" onClick={previous}>
              ← Anterior
            </button>
          ) : (
            <div role="status">
              <strong className={right ? "fim-yes" : "fim-no"}>
                {right
                  ? "Acertache!"
                  : "Era a " + letters[question.correct] + "."}
              </strong>
              <span className="sr-only">
                {" "}
                {question.options[question.correct]}.{" "}
              </span>
              {other !== undefined && (
                <small>
                  <bdi>{rival?.name}</bdi> marcou {letters[other]}
                </small>
              )}
            </div>
          )}
          <button
            className="fim-action"
            ref={nextButton}
            onClick={next}
            aria-describedby="fim-explanation"
          >
            {index === total - 1 ? "Ver resultado" : "Seguinte"}{" "}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </div>
  );
}
