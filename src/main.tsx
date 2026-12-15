import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import pt from "@/shared/i18n/messages/pt";
import en from "@/shared/i18n/messages/en";
import { Visit } from "@/visit/Visit";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces/standard.css";
import "@/visit/visit.css";

void i18n.use(initReactI18next).init({
  lng: "pt",
  fallbackLng: "pt",
  resources: { pt: { translation: pt }, en: { translation: en } },
  interpolation: { escapeValue: false },
});

const root = document.getElementById("root");

if (!root) {
  throw new Error("Root element #root is missing");
}

createRoot(root).render(
  <StrictMode>
    <Visit />
  </StrictMode>,
);
