import { type Config } from "@/protocols/Config";
import { defaultTheme } from "@/shared/theme/defaultTheme.ts";
import { i18nConfig } from "@/shared/i18n/config.ts";
import { applicationName } from "@/config/constants";

export { applicationName };

const base = {
  applicationName,
  environment: "prod",
  authToken: "",
  theme: defaultTheme,
  i18n: i18nConfig,
  firebaseConfig: {
    apiKey: "AIzaSyDFpqY-3ilUZP2KHUVc65ihk7KnTTAdOh0",
    authDomain: "gifted-healer-416806.firebaseapp.com",
    projectId: "gifted-healer-416806",
    storageBucket: "gifted-healer-416806.firebasestorage.app",
    messagingSenderId: "340037244633",
    appId: "1:340037244633:web:a82381d2c852a2901ad0c8",
  },
} satisfies Config;

export default base;
