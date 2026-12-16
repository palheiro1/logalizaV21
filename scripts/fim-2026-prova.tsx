// Apenas na cópia autónoma para revisom, nunca na partida publicada.
import React, { useState } from "react";
import ReactDOM from "react-dom";
import { Quiz } from "../src/fim-2026/Quiz";
import { encodeDuel, decodeDuel } from "../src/fim-2026/duel";
import { questions } from "../src/fim-2026/questions";
import "../src/index.css";
import "../src/fim-2026/cover.css";
import "../src/fim-2026/quiz.css";

const demo = encodeDuel(
  "Exemplo",
  questions.map(({ correct }, i) =>
    i % 3 === 0 || i % 11 === 2 ? (correct + 1) % 4 : correct
  )
);

function Preview() {
  const [hash, setHash] = useState("");
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  return (
    <>
      <div className="prova">
        <strong>Prova local</strong>
        <button
          onClick={() => {
            setHash("");
            setInvalid(false);
          }}
        >
          A sós
        </button>
        <button
          onClick={() => {
            setHash("#reto=" + demo);
            setInvalid(false);
          }}
        >
          Duelo de exemplo
        </button>
        <details>
          <summary>Desafios</summary>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const token = value.trim().split("#reto=").pop();
              setInvalid(!decodeDuel(token));
              if (decodeDuel(token)) {
                setHash("#reto=" + token);
                event.currentTarget.closest("details")!.open = false;
              }
            }}
          >
            <input
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Cola o código do desafio"
              aria-label="Código do desafio"
            />
            <button>Abrir</button>
            {invalid && <span role="alert">Código inválido</span>}
          </form>
        </details>
      </div>
      <Quiz key={hash} hash={hash} userId="prova-2026" offline />
    </>
  );
}

ReactDOM.render(<Preview />, document.getElementById("root"));
