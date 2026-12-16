import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { useAuth } from "../contexts/AuthContext";
import { LoginModal } from "../components/auth/LoginModal";
import { ProfilePanel } from "../components/ProfilePanel";
import { getAvatarColorClass, normalizeAvatarEmoji } from "../domain/avatar";
export interface Standing {
  username: string;
  avatar_emoji: string | null;
  avatar_color: string | null;
  rank: number;
  rank_delta: number | null;
  total_score: number;
  today_score: number;
  days_played: number;
  perfect: number;
  bonuses?: number;
  mine: boolean;
}
export interface Board {
  month: string;
  preseason: boolean;
  rows: Standing[];
}

interface ChampionshipProps {
  leaderboard: (previous: boolean) => Promise<Board>;
  setPlayer: (player: string | null | undefined) => void;
  rules: React.ReactNode;
  trainingMessage?: React.ReactNode;
}

function PlayerRow({ entry, podium }: { entry: Standing; podium: boolean }) {
  const delta = entry.rank_delta;
  const medal = podium && ["🥇", "🥈", "🥉"][entry.rank - 1];
  return (
    <li className={entry.mine ? "mine" : ""}>
      <strong>{medal || "#" + entry.rank}</strong>
      <span className={"face " + getAvatarColorClass(entry.avatar_color)}>
        {normalizeAvatarEmoji(entry.avatar_emoji)}
      </span>
      <div>
        <b>
          {entry.username}
          {entry.mine && " · Tu"}
        </b>
        <small>
          {entry.days_played} {entry.days_played === 1 ? "dia" : "dias"} ·{" "}
          {entry.perfect} {entry.perfect === 1 ? "perfeito" : "perfeitos"} · +
          {(entry.bonuses ?? entry.perfect) * 20} de bónus
        </small>
      </div>
      <strong>
        {entry.total_score}
        <small>pontos</small>
      </strong>
      {!podium && (
        <span className={delta && delta > 0 ? "up" : "delta"}>
          {delta
            ? (delta > 0 ? "↑" : "↓") + Math.abs(delta)
            : delta === null
            ? "—"
            : "="}
        </span>
      )}
    </li>
  );
}

function League({
  leaderboard,
  rules,
  trainingMessage,
  member,
  login,
  dismiss,
}: Omit<ChampionshipProps, "setPlayer"> & {
  member: boolean;
  login: () => void;
  dismiss: () => void;
}) {
  const trainingOnly = !!trainingMessage;
  const ref = useRef<HTMLDialogElement>(null);
  const [previous, setPrevious] = useState(false);
  const [retry, setRetry] = useState(0);
  const [board, setBoard] = useState<Awaited<
    ReturnType<typeof leaderboard>
  > | null>(null);
  const [failed, setFailed] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (trainingOnly) return;
    let current = true;
    setFailed("");
    setBoard(null);
    leaderboard(previous).then(
      (data) => {
        if (current) setBoard(data);
      },
      (error) => {
        if (current)
          setFailed(
            error?.code === "PGRST202"
              ? "O campeonato abre em breve. Por agora, as viagens som de treino e nom somam pontos."
              : "Nom conseguimos carregar a classificaçom. Podes continuar a treinar."
          );
      }
    );
    return () => {
      current = false;
    };
  }, [previous, retry, leaderboard, trainingOnly]);
  const mine = board?.rows.find((row) => row.mine);
  const month =
    board &&
    new Intl.DateTimeFormat("pt-PT", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(board.month + "T12:00:00Z"));
  return (
    <dialog
      id="league"
      ref={ref}
      aria-labelledby="league-title"
      onClose={dismiss}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <section>
        <div className="dialoghead">
          <h2 id="league-title">Campeonato mensal</h2>
          <button
            type="button"
            className="close"
            aria-label="Fechar"
            onClick={dismiss}
          >
            ×
          </button>
        </div>
        <div className="league-tabs" hidden={trainingOnly}>
          <button aria-pressed={!previous} onClick={() => setPrevious(false)}>
            Este mês
          </button>
          <button aria-pressed={previous} onClick={() => setPrevious(true)}>
            Mês anterior
          </button>
        </div>
        <div aria-live="polite">
          {failed && (
            <p>
              {failed}
              <button className="outline" onClick={() => setRetry(retry + 1)}>
                Tentar de novo
              </button>
            </p>
          )}
          {trainingMessage}
          {!trainingOnly && !failed && !board && (
            <p>A carregar a classificaçom…</p>
          )}
          {board && (
            <>
              <p className="month">
                {month}
                {board.preseason && " · Pré-temporada"}
              </p>
              {board.preseason && !previous && (
                <p>
                  Os pontos deste mês contam para a pré-temporada. O primeiro
                  campeonato oficial começa do zero no dia 1 do próximo mês.
                </p>
              )}
              {mine && (
                <div className="personal">
                  <b>
                    #{mine.rank} · {mine.total_score} pontos
                  </b>
                  {!previous && <span>Hoje +{mine.today_score}</span>}
                </div>
              )}
              {!board.rows.length && (
                <p>
                  {previous
                    ? "Ainda nom há resultados deste mês."
                    : "Ainda nom há resultados. Quem chega primeiro?"}
                </p>
              )}
              <ol>
                {board.rows.map((entry) => (
                  <PlayerRow
                    key={entry.username}
                    entry={entry}
                    podium={previous}
                  />
                ))}
              </ol>
            </>
          )}
        </div>
        {!member && board && !previous && (
          <p>
            Entra antes de jogar para somar pontos. As viagens de treino ficam
            fora da classificaçom.
          </p>
        )}
        <details>
          <summary>Como ganhar pontos</summary>
          {rules}
          <p>
            O dia muda à meia-noite na Galiza. Cada mês começa umha nova
            classificaçom.
          </p>
        </details>
        {!member && (
          <button className="solid join" onClick={login}>
            Entrar com a conta da Logaliza
          </button>
        )}
      </section>
    </dialog>
  );
}

export function ChampionshipAccount({
  setPlayer,
  ...options
}: ChampionshipProps) {
  const { user, profile, loading } = useAuth();
  const [panel, setPanel] = useState<"login" | "profile" | "league" | null>(
    null
  );
  const close = () => setPanel(null);
  const player = loading ? undefined : user?.id ?? null;
  useEffect(() => {
    setPlayer(player);
    close();
  }, [player, setPlayer]);
  useEffect(() => {
    const open = () => setPanel("league");
    const triggers = [
      document.getElementById("standings"),
      document.getElementById("myPoints"),
    ];
    triggers.forEach((b) => b?.addEventListener("click", open));
    return () => triggers.forEach((b) => b?.removeEventListener("click", open));
  }, []);
  return (
    <>
      <button
        id="accountButton"
        disabled={loading}
        onClick={() => setPanel(user ? "profile" : "login")}
        aria-label={
          user
            ? "Perfil de " + (profile?.username ?? "jogador")
            : "Entrar na Logaliza"
        }
      >
        {loading ? (
          "…"
        ) : user ? (
          <>
            <span
              className={"face " + getAvatarColorClass(profile?.avatar_color)}
            >
              {normalizeAvatarEmoji(profile?.avatar_emoji)}
            </span>
            <span className="nickname">{profile?.username}</span>
          </>
        ) : (
          "Entrar"
        )}
      </button>
      <LoginModal isOpen={panel === "login"} close={close} />
      <ProfilePanel isOpen={panel === "profile"} close={close} />
      {panel === "league" &&
        ReactDOM.createPortal(
          <League
            {...options}
            member={!!user}
            login={() => setPanel("login")}
            dismiss={close}
          />,
          document.getElementById("root")!
        )}
    </>
  );
}
