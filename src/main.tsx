import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./ui/styles/reset.css";
import "./ui/styles/fonts.css";
import "./ui/styles/style.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
