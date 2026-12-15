import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  type User,
} from "firebase/auth";
import type { FirebaseApp } from "firebase/app";
import {
  type AuthPort,
  type AuthStateObserver,
  type AuthUser,
} from "@/application/ports/AuthPort";
import { AUTH_ERROR_KEYS } from "@/domain/auth/errorKeys";

const FIREBASE_CODE_KEYS: Record<string, string> = {
  "auth/email-already-in-use": AUTH_ERROR_KEYS.emailInUse,
  "auth/invalid-email": AUTH_ERROR_KEYS.invalidEmail,
  "auth/invalid-credential": AUTH_ERROR_KEYS.invalidCredential,
  "auth/wrong-password": AUTH_ERROR_KEYS.invalidCredential,
  "auth/user-not-found": AUTH_ERROR_KEYS.invalidCredential,
  "auth/weak-password": AUTH_ERROR_KEYS.weakPassword,
  "auth/too-many-requests": AUTH_ERROR_KEYS.tooManyRequests,
  "auth/network-request-failed": AUTH_ERROR_KEYS.networkFailed,
  "auth/popup-closed-by-user": AUTH_ERROR_KEYS.popupClosed,
  "auth/cancelled-popup-request": AUTH_ERROR_KEYS.popupClosed,
};

function firebaseAuthCode(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return null;
}

export type GoogleAuthStrategy = "popup" | "redirect" | "auto";

function mapUser(user: User | null): AuthUser | null {
  if (!user) {
    return null;
  }

  return {
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    emailVerified: user.emailVerified,
  };
}

function shouldUseRedirect(strategy: GoogleAuthStrategy) {
  if (strategy === "redirect") {
    return true;
  }

  if (strategy === "popup") {
    return false;
  }

  if (typeof window === "undefined") {
    return true;
  }

  return (
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768
  );
}

export class FirebaseAuthAdapter implements AuthPort {
  private auth;

  constructor(
    firebaseApp: FirebaseApp,
    private readonly googleAuthStrategy: GoogleAuthStrategy = "popup",
  ) {
    this.auth = getAuth(firebaseApp);
  }

  async handleRedirectResult(): Promise<AuthUser | null> {
    const result = await getRedirectResult(this.auth);
    return mapUser(result?.user ?? null);
  }

  async login(email: string, password: string): Promise<void> {
    try {
      const userCredential = await signInWithEmailAndPassword(
        this.auth,
        email,
        password,
      );

      await this.ensureVerified(userCredential.user);
      await userCredential.user.getIdToken();
    } catch (error) {
      throw this.toAuthError(error, AUTH_ERROR_KEYS.loginFailed);
    }
  }

  async loginWithGoogle(): Promise<void> {
    const provider = new GoogleAuthProvider();

    try {
      if (shouldUseRedirect(this.googleAuthStrategy)) {
        await signInWithRedirect(this.auth, provider);
        return;
      }

      const userCredential = await signInWithPopup(this.auth, provider);
      await this.ensureVerified(userCredential.user);
      await userCredential.user.getIdToken();
    } catch (error) {
      throw this.toAuthError(error, AUTH_ERROR_KEYS.googleLoginFailed);
    }
  }

  async signUp(email: string, password: string): Promise<void> {
    try {
      const userCredential = await createUserWithEmailAndPassword(
        this.auth,
        email,
        password,
      );
      await sendEmailVerification(userCredential.user);
    } catch (error) {
      throw this.toAuthError(error, AUTH_ERROR_KEYS.signUpFailed);
    }
  }

  async logout(): Promise<void> {
    await signOut(this.auth);
  }

  observeAuthState(callback: AuthStateObserver): () => void {
    return onAuthStateChanged(this.auth, (user) => {
      callback(mapUser(user));
    });
  }

  async getAuthToken(): Promise<string | null> {
    const user = this.auth.currentUser;
    if (!user) {
      return null;
    }

    return user.getIdToken();
  }

  getCurrentUser(): AuthUser | null {
    return mapUser(this.auth.currentUser);
  }

  async isLogged(): Promise<boolean> {
    return new Promise((resolve) => {
      const unsubscribe = this.observeAuthState((user) => {
        resolve(Boolean(user));
        unsubscribe();
      });
    });
  }

  async isEmailVerified(): Promise<boolean> {
    return new Promise((resolve) => {
      const unsubscribe = this.observeAuthState((user) => {
        resolve(Boolean(user?.emailVerified));
        unsubscribe();
      });
    });
  }

  private async ensureVerified(user: User) {
    if (!user.emailVerified) {
      await sendEmailVerification(user);
      throw new Error(AUTH_ERROR_KEYS.verifyEmail);
    }
  }

  private toAuthError(error: unknown, fallback: string) {
    const code = firebaseAuthCode(error);
    const mapped = code ? FIREBASE_CODE_KEYS[code] : undefined;

    if (mapped) {
      return new Error(mapped, { cause: error });
    }

    if (error instanceof Error && error.message.startsWith("errors.")) {
      return error;
    }

    return new Error(fallback, { cause: error });
  }
}
