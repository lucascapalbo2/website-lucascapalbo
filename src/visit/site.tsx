import { StrictMode } from "react";
import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import en from "@/shared/i18n/messages/en";
import pt from "@/shared/i18n/messages/pt";
import type { Locale } from "./pieces";
import { Visit } from "./Visit";

/** The whole page in one language. The build writes it as HTML, and the browser carries on from there. */
export function site(locale: Locale) {
  const i18n = createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    fallbackLng: "pt",
    resources: { pt: { translation: pt }, en: { translation: en } },
    interpolation: { escapeValue: false },
  });
  return (
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <Visit />
      </I18nextProvider>
    </StrictMode>
  );
}
