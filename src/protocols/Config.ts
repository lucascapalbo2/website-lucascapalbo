import { type ThemeConfig } from "@/shared/theme/types";
import { type I18nConfig } from "@/shared/i18n/types";

export type Environment = "prod" | "staging" | "test" | "preview";

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface Config {
  applicationName: string;
  environment: Environment;
  authToken: string;
  firebaseConfig: FirebaseConfig;
  theme: ThemeConfig;
  i18n: I18nConfig;
}
