import type { Locale } from "./pieces";

/** Each language has its own address, so a link opens in the language it was sent in. */
export const addresses: Record<Locale, string> = { pt: "/", en: "/en/" };

export const localeAt = (path: string): Locale => (/^\/en(\/|$)/.test(path) ? "en" : "pt");
