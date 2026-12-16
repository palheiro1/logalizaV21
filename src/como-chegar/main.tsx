import React from "react";
import ReactDOM from "react-dom";
import "../i18n";
import "./base.css";
import "./game.css";
import "./league.css";
import "./layout.css";
import { AuthProvider } from "../contexts/AuthContext";
import { ChampionshipAccount } from "../components/ChampionshipAccount";
import { leaderboard, trainingOnly } from "./api";
import { setPlayer } from "./game";

ReactDOM.render(
  <AuthProvider syncOriginalHistory={false}>
    <ChampionshipAccount
      setPlayer={setPlayer}
      leaderboard={leaderboard}
      trainingMessage={
        trainingOnly ? (
          <p>
            <b>O campeonato abre em breve.</b> Já podes praticar o Clássico e o
            Desvio do dia. Durante esta fase de treino as viagens ficam neste
            dispositivo e nom somam pontos.
          </p>
        ) : null
      }
      rules={
        <>
          <p>
            No Clássico, qualquer caminho contínuo vale. Começas com 100
            pontos e descontas 25 por cada passo acima do mínimo, erro ou pista,
            até zero. Um Desvio perfeito soma mais 20.
          </p>
          <p>
            Umha partida por modalidade e por dia. Podes retomá-la noutro
            dispositivo. O modo fácil, as repetiçons e as viagens de treino
            ficam fora da classificaçom.
          </p>
          <p>
            Em caso de empate contam os Clássicos perfeitos, os Desvios
            perfeitos e depois o menor número de pistas. Se persistir o empate,
            partilha-se a posiçom.
          </p>
        </>
      }
    />
  </AuthProvider>,
  document.getElementById("account")
);
