import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { LoginModal } from "../components/auth/LoginModal";
import { ProfilePanel } from "../components/ProfilePanel";
import { AnalyticsPreferences } from "../components/AnalyticsPreferences";
import { getAvatarColorClass, normalizeAvatarEmoji } from "../domain/avatar";
import { configureAnalytics } from "../lib/analyticsProviders";
import { consentKey, recordAnnualEvent } from "../lib/gameAnalytics";
import { useSettings } from "../hooks/useSettings";
import { Quiz } from "./Quiz";
import { recordQuizEvent } from "./count";
import { DailyCard } from "./DailyCard";
import { useAnnualProgress } from "./useAnnualProgress";
import { edition, total } from "./storage";
import { example } from "./example";
import "../i18n";
import "../index.css";
import "./cover.css";
import "./quiz.css";

const demo = edition === "review" ? example : undefined;
const autoStart = new URLSearchParams(location.search).get("jogar") === "1";

function Special() {
  const { user, loading } = useAuth();
  const [settings] = useSettings();
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      settings.theme === "dark"
    );
    const onHashChange = () => setHash(location.hash);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [settings.theme]);

  if (demo)
    return (
      <Quiz
        example={demo}
        hash=""
        renderDaily={(outcome) => (
          <DailyCard settings={settings} outcome={outcome} />
        )}
      />
    );
  if (loading) return <p role="status">A preparar a partida…</p>;
  return (
    <AccountQuiz key={user?.id ?? "guest"} hash={hash} settings={settings} />
  );
}

function AccountQuiz({
  hash,
  settings,
}: {
  hash: string;
  settings: ReturnType<typeof useSettings>[0];
}) {
  const { user, profile } = useAuth();
  const [panel, setPanel] = useState<"profile" | "login" | null>(null);
  const close = () => setPanel(null);
  const { game, status, changed, guest, claim, claiming } = useAnnualProgress(
    user?.id
  );
  const [skip, setSkip] = useState(false);
  const offer =
    user && !skip && guest.answers.length > 0 && !game.answers.length;
  const name = profile?.username;
  const button = user ? (
    <button
      className="fim-account"
      onClick={() => setPanel("profile")}
      aria-label={"Perfil de " + (name || "jogador")}
    >
      <span
        className={getAvatarColorClass(profile?.avatar_color)}
        aria-hidden="true"
      >
        {normalizeAvatarEmoji(profile?.avatar_emoji)}
      </span>
      <bdi>{name || "Perfil"}</bdi>
    </button>
  ) : (
    <button
      className="fim-account"
      onClick={() => {
        recordAnnualEvent({ type: "fim_login_open" });
        setPanel("login");
      }}
    >
      Entrar
    </button>
  );

  if (status === "loading" || claiming)
    return <p role="status">A recuperar a partida…</p>;
  const notice = (
    <>
      {edition === "review" && (
        <p className="fim-trial">
          Em provas · A partida nom conta para o lançamento.
        </p>
      )}
      {user && (
        <div className="fim-sync" role="status">
          {status === "offline" ? (
            <>
              Sem sincronizar.{" "}
              <button onClick={() => changed()}>Tentar de novo</button>
            </>
          ) : status === "conflict" ? (
            "As respostas eram diferentes. Mantivemos a partida já guardada na conta."
          ) : status === "saving" ? (
            "A guardar na tua conta…"
          ) : game.answers.length ? (
            "✓ Partida guardada na tua conta"
          ) : (
            "A partida guarda-se na tua conta."
          )}
        </div>
      )}
      {offer && status === "ready" && (
        <section className="fim-claim">
          <p>
            Há umha partida sem conta neste navegador ({guest.answers.length}/
            {total}). É tua?
          </p>
          <button className="fim-action" onClick={claim}>
            Guardar na minha conta
          </button>
          <button onClick={() => setSkip(true)}>Nom é minha</button>
        </section>
      )}
      {user && !skip && !!game.answers.length && !!guest.answers.length && (
        <p className="fim-sync">
          A partida sem conta fica à parte neste navegador. Para jogá-la, fecha
          a sessom.
        </p>
      )}
    </>
  );

  return (
    <>
      <Quiz
        key={hash}
        userId={user?.id}
        profileName={name}
        accountButton={button}
        accountNotice={notice}
        preferences={<AnalyticsPreferences />}
        hash={hash}
        synced={game}
        onProgress={changed}
        onEvent={recordQuizEvent}
        renderDaily={(outcome) => (
          <DailyCard userId={user?.id} settings={settings} outcome={outcome} />
        )}
        autoStart={autoStart && !offer}
      />
      {panel === "login" && <LoginModal isOpen close={close} />}
      {panel === "profile" && <ProfilePanel isOpen close={close} />}
    </>
  );
}

configureAnalytics();
window.addEventListener("storage", (event) => {
  if (event.key === consentKey || event.key === null) configureAnalytics();
});
ReactDOM.render(
  <AuthProvider syncOriginalHistory={false}>
    <Special />
  </AuthProvider>,
  document.getElementById("root")
);
