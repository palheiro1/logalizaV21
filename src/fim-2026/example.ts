import { encodeDuel } from "./duel";
import { questions } from "./questions";

// An isolated result for reviewers. The flag is absent from release builds.
const reviewNumber = Number(new URLSearchParams(location.search).get("prova"));
export const example =
  reviewNumber &&
  Number.isInteger(reviewNumber) &&
  reviewNumber > 0 &&
  reviewNumber <= questions.length + 1
    ? {
        question: reviewNumber <= questions.length ? reviewNumber : undefined,
        answers: questions.map(
          ({ correct }, i) => (correct + Number(i % 3 === 0)) % 4
        ),
        rival: encodeDuel(
          "Exemplo",
          questions.map(({ correct }, i) => (correct + Number(i % 4 === 0)) % 4)
        ),
      }
    : undefined;
