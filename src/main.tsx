import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import Mini from "./Mini";

const params = new URLSearchParams(window.location.search);
const isMini = params.get("window") === "mini";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {isMini ? <Mini /> : <App />}
  </React.StrictMode>
);