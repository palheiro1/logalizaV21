import React from "react";
import ReactDOM from "react-dom";
import { configureAnalytics } from "./lib/analyticsProviders";
import { consentKey } from "./lib/gameAnalytics";
import "./index.css";
import "./i18n";
import App from "./App";
import { consumeGameReturn } from "./config/app";
import { supabase } from "./lib/supabase";
import * as serviceWorkerRegistration from "./serviceWorkerRegistration";
import reportWebVitals from "./reportWebVitals";

function mount() {
  ReactDOM.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
    document.getElementById("root")
  );
}

// Let Supabase consume the OAuth callback on its configured origin before
// going back to the game. Never forward the URL fragment or its credentials.
const returnTo = consumeGameReturn();
if (returnTo) {
  supabase.auth.getSession().then(({ data }) => {
    if (data.session) window.location.replace(returnTo);
    else mount();
  }, mount);
} else {
  mount();
}

configureAnalytics();
window.addEventListener("storage", (event) => {
  if (event.key === consentKey || event.key === null) configureAnalytics();
});

// Remove registrations left by older versions of the application.
serviceWorkerRegistration.unregister();

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
