import pt from "./messages/pt.ts";
import en from "./messages/en.ts";
import es from "./messages/es.ts";
import { type I18nConfig } from "./types.ts";

export const i18nConfig: I18nConfig = {
  defaultLocale: "pt",
  supportedLocales: ["pt", "en", "es"],
  messages: {
    pt,
    en,
    es,
  },
};
