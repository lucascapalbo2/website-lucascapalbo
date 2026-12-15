export type AuthUser = {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  emailVerified?: boolean;
};

export type AuthStateObserver = (user: AuthUser | null) => void;

export interface AuthPort {
  login(email: string, password: string): Promise<void>;
  loginWithGoogle(): Promise<void>;
  signUp(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  observeAuthState(callback: AuthStateObserver): () => void;
  getAuthToken(): Promise<string | null>;
  getCurrentUser(): AuthUser | null;
  isLogged(): Promise<boolean>;
  handleRedirectResult?(): Promise<AuthUser | null>;
  isEmailVerified?(): Promise<boolean>;
}
