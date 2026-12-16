import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { useSettings } from "../hooks/useSettings";
import { Quiz } from "./Quiz";
import { ReviewDaily, ReviewDailyCard } from "./ReviewDaily";
import { example } from "./example";
import "../index.css";
import "./cover.css";
import "./quiz.css";

function Preview() {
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

  if (location.pathname === "/") return <ReviewDaily />;
  return (
    <Quiz
      key={hash}
      hash={hash}
      example={example}
      renderDaily={(outcome) => <ReviewDailyCard outcome={outcome} />}
      autoStart={new URLSearchParams(location.search).get("jogar") === "1"}
    />
  );
}

ReactDOM.render(<Preview />, document.getElementById("root"));
