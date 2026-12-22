export type Locale = "pt" | "en" | "es";

export type Messages = {
  visit: {
    title: string;
    preview: string;
    contact: string;
    projects: string;
    back: string;
    work: string;
    location: string;
    spin: string;
    serves: string;
    parts: string;
    served: string;
    done: string;
    linkedin: string;
    store: string;
    newTab: string;
    objects: Record<"top" | "nubank" | "ajudme" | "couvert" | "antes", string>;
    copy: string;
    copied: string;
  };
  manifest: {
    description: string;
  };
};

export type I18nConfig = {
  defaultLocale: Locale;
  supportedLocales: Locale[];
  messages: Record<Locale, Messages>;
};
