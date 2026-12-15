import { i18nConfig } from "../i18n/config.ts";

export function formatApplicationName(name: string) {
  if (!name) {
    return i18nConfig.messages[i18nConfig.defaultLocale].common.appNameFallback;
  }

  return name.charAt(0).toUpperCase() + name.slice(1);
}
