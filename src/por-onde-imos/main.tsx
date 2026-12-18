import React from "react";
import ReactDOM from "react-dom";
import "../i18n";
import "../como-chegar/base.css";
import "../../por-onde-imos/estilo.css";
import "../components/Championship.css";
import "./conta.css";
import { AuthProvider } from "../contexts/AuthContext";
import { ChampionshipAccount } from "../components/ChampionshipAccount";
import { start } from "../../por-onde-imos/jogo.mjs";
import { leaderboard, play, today } from "./api";

const setPlayer = start({ today, play });

ReactDOM.render(
  <AuthProvider syncOriginalHistory={false}>
    <ChampionshipAccount
      setPlayer={setPlayer}
      leaderboard={leaderboard}
      rules={
        <>
          <p>
            O desafio de hoje vale 100 pontos. Por cada erro distinto no mesmo
            passo perdes 25. Ao quarto erro a partida termina com zero pontos
            e vês a soluçom. Chega polo caminho mais curto e sem erros para
            somar mais 20.
          </p>
          <p>
            Conta umha viagem por dia. Podes retomá-la noutro dispositivo. O
            modo fácil deixa a viagem fora da classificaçom. As repetiçons e as
            outras rotas som de treino.
          </p>
          <p>
            Em caso de empate ganha quem tenha mais viagens perfeitas, depois
            quem tenha menos erros e por último quem dera menos passos extra. Se
            o empate continuar, partilha-se a posiçom.
          </p>
        </>
      }
    />
  </AuthProvider>,
  document.getElementById("account")
);
