import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./style.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { startBot } from "./bot";
import { ensureStorage } from "./storage";

declare module "react" {
  interface CSSProperties {
    [custom: `--${string}`]: string | number;
  }
}

ensureStorage();
startBot();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
