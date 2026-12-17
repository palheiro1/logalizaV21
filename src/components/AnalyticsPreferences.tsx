import React, { useEffect, useRef, useState } from "react";
import { configureAnalytics } from "../lib/analyticsProviders";
import { browserOptsOut, Consent, consentKey, readConsent, saveConsent } from "../lib/gameAnalytics";

export function AnalyticsPreferences() {
  const [choice, setChoice] = useState(readConsent);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== consentKey && event.key !== null) return;
      setChoice(readConsent());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function choose(value: Consent) {
    saveConsent(value);
    configureAnalytics();
    setChoice(readConsent());
    if (disclosure.current) disclosure.current.open = false;
    summary.current?.focus();
  }

  if (import.meta.env.VITE_FIM_2026_STAGING === "1") return null;

  return (
    <details ref={disclosure} open={choice === null} className="my-4 rounded border border-gray-200 px-3 py-2 text-sm dark:border-gray-700">
      <summary ref={summary} className="cursor-pointer font-semibold">Privacidade e estatísticas</summary>
      <p className="mt-2">
        A Vercel conta visitas sem cookies. Nas 40 do ano, o Logaliza soma
        umha partida começada ao responder à primeira pergunta e umha terminada
        ao responder à última. Só guardamos os totais diários desta contagem,
        sem nomes, identificadores ou respostas. Podes desativar ambas as
        contagens aqui.
      </p>
      <p className="mt-2">
        Se aceitares a medição adicional, medimos também as partidas do diário,
        as tentativas, os bónus e a origem da visita. Nas 40 do ano medimos o
        início e o fim de cada partida, onde se interrompe o jogo, a pontuaçom
        final, os convites, as partilhas e os registos, sem enviar nomes,
        ligaçons de desafio nem respostas às estatísticas. Também contamos
        quantas pessoas voltam a jogar um dia e sete dias depois de chegarem
        polo especial de fim de ano.
        Medimos o desempenho e ativamos o Google Analytics. Podes jogar com qualquer escolha.
      </p>
      {browserOptsOut() ? (
        <p className="mt-2">O teu navegador pediu privacidade. As estatísticas estám desativadas.</p>
      ) : (
        <>
          {choice && (
            <p className="mt-2">
            {choice === "granted" ? "Contagens e medição adicional ativas." : "Estatísticas desativadas."}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {(["granted", "denied"] as const).map(value => (
              <button key={value} type="button" onClick={() => choose(value)}
                className="rounded border border-current px-3 py-1.5 font-medium focus-visible:outline-offset-2">
                {value === "granted" ? "Aceitar medição adicional" : "Desativar estatísticas"}
              </button>
            ))}
          </div>
        </>
      )}
    </details>
  );
}
