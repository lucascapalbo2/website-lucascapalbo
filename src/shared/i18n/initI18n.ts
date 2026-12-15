import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { i18nConfig } from "@/shared/i18n/config";
import { type Locale } from "@/shared/i18n/types";

const STORAGE_KEY = "app-locale";

function getStoredLocale(): Locale | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && i18nConfig.supportedLocales.includes(stored as Locale)) {
    return stored as Locale;
  }

  return null;
}

function getBrowserLocale(): Locale {
  const browserLocale = navigator.language.slice(0, 2);
  if (i18nConfig.supportedLocales.includes(browserLocale as Locale)) {
    return browserLocale as Locale;
  }

  return i18nConfig.defaultLocale;
}

export function initI18n() {
  const locale = getStoredLocale() ?? getBrowserLocale();

  void i18n.use(initReactI18next).init({
    resources: Object.fromEntries(
      i18nConfig.supportedLocales.map((language) => [
        language,
        { translation: i18nConfig.messages[language] },
      ]),
    ),
    lng: locale,
    fallbackLng: i18nConfig.defaultLocale,
    interpolation: {
      escapeValue: false,
    },
  });

  document.documentElement.lang = locale;
}

export function setAppLocale(locale: Locale) {
  localStorage.setItem(STORAGE_KEY, locale);
  void i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
}

export { i18n };
