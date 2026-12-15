export type Locale = "pt" | "en" | "es";

export type Messages = {
  common: {
    login: string;
    logout: string;
    yes: string;
    close: string;
    menu: string;
    appNameFallback: string;
    profileAlt: string;
    emptyValue: string;
    or: string;
    preferences: {
      language: string;
      theme: string;
      themeLight: string;
      themeDark: string;
      themeSystem: string;
    };
  };
  nav: {
    home: string;
    teste: string;
    profile: string;
    activity: string;
  };
  auth: {
    welcomeBack: string;
    createAccount: string;
    email: string;
    password: string;
    signIn: string;
    signUp: string;
    signInGoogle: string;
    signUpGoogle: string;
    toggleToSignIn: string;
    toggleToSignUp: string;
    emailRequired: string;
    passwordRequired: string;
    accountCreated: string;
    welcomeBackToast: string;
    pleaseWait: string;
    continueWithGoogle: string;
    authSubtitle: string;
    needAccount: string;
    haveAccount: string;
    signedOut: string;
    signOutFailed: string;
  };
  pages: {
    home: {
      title: string;
      subtitle: string;
      headline: string;
      lede: string;
      tile1Title: string;
      tile1Body: string;
      tile2Title: string;
      tile2Body: string;
      section1Title: string;
      section1Body: string;
      section2Title: string;
      section2Body: string;
    };
    me: {
      title: string;
      name: string;
      email: string;
      emailVerified: string;
      namePlaceholder: string;
      emailPlaceholder: string;
    };
    teste: {
      title: string;
      body: string;
    };
    activity: {
      title: string;
      subtitle: string;
      body: string;
    };
    profile: {
      title: string;
      subtitle: string;
      email: string;
      signOut: string;
    };
    login: {
      titleSignIn: string;
      titleSignUp: string;
    };
    error: {
      title: string;
      body: string;
      reload: string;
    };
    auth: {
      fallbackError: string;
    };
  };
  errors: {
    auth: {
      loginFailed: string;
      googleLoginFailed: string;
      logoutFailed: string;
      signUpFailed: string;
      verifyEmail: string;
      authFailed: string;
      googleSignInFailed: string;
      emailInUse: string;
      invalidEmail: string;
      invalidCredential: string;
      weakPassword: string;
      tooManyRequests: string;
      networkFailed: string;
      popupClosed: string;
    };
    privateRoute: {
      title: string;
      action: string;
    };
  };
  footer: {
    copyright: string;
  };
  visit: {
    contact: string;
    projects: string;
    back: string;
    work: string;
    location: string;
    rotate: string;
    spin: string;
    serves: string;
    parts: string;
    linkedin: string;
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
