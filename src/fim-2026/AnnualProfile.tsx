import React from "react";
import { score } from "./duel";
import { path, readProgress, total } from "./storage";

export default function AnnualProfile({
  userId,
  close,
}: {
  userId: string;
  close: () => void;
}) {
  const { answers } = readProgress(userId);
  if (!answers.length) return null;
  const complete = answers.length === total;
  return (
    <section className="my-4 rounded-lg bg-teal-50 p-3 text-teal-950 dark:bg-slate-800 dark:text-teal-100">
      <h3 className="font-bold">As 40 do ano · 2026</h3>
      <p>
        {complete
          ? score(answers) + " de 40 acertos"
          : answers.length + " de 40 respostas"}
      </p>
      {location.pathname.startsWith(path) ? (
        <button type="button" className="mt-1 underline" onClick={close}>
          Voltar à partida
        </button>
      ) : (
        <a
          className="mt-1 inline-block underline"
          href={path + (complete ? "" : "?jogar=1")}
        >
          {complete ? "Ver resultado e desafiar" : "Continuar a partida"} →
        </a>
      )}
    </section>
  );
}
