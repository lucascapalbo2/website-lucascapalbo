export const AUTH_ERROR_KEYS = {
  loginFailed: "errors.auth.loginFailed",
  googleLoginFailed: "errors.auth.googleLoginFailed",
  logoutFailed: "errors.auth.logoutFailed",
  signUpFailed: "errors.auth.signUpFailed",
  verifyEmail: "errors.auth.verifyEmail",
  authFailed: "errors.auth.authFailed",
  googleSignInFailed: "errors.auth.googleSignInFailed",
  emailInUse: "errors.auth.emailInUse",
  invalidEmail: "errors.auth.invalidEmail",
  invalidCredential: "errors.auth.invalidCredential",
  weakPassword: "errors.auth.weakPassword",
  tooManyRequests: "errors.auth.tooManyRequests",
  networkFailed: "errors.auth.networkFailed",
  popupClosed: "errors.auth.popupClosed",
} as const;

export type AuthErrorKey = (typeof AUTH_ERROR_KEYS)[keyof typeof AUTH_ERROR_KEYS];
