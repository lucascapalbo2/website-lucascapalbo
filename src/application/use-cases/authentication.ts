import { type AuthPort } from "@/application/ports/AuthPort";
import { AUTH_ERROR_KEYS } from "@/domain/auth/errorKeys";

function clearAuthCookies() {
  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const eqPos = cookie.indexOf("=");
    const name = eqPos > -1 ? cookie.substring(0, eqPos) : cookie;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

async function login(authPort: AuthPort, email: string, password: string) {
  try {
    await authPort.login(email, password);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : AUTH_ERROR_KEYS.loginFailed;
    throw new Error(message, { cause: error });
  }
}

async function loginWithGoogle(authPort: AuthPort) {
  try {
    await authPort.loginWithGoogle();
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : AUTH_ERROR_KEYS.googleLoginFailed;
    throw new Error(message, { cause: error });
  }
}

async function logout(authPort: AuthPort) {
  try {
    await authPort.logout();
    clearAuthCookies();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : AUTH_ERROR_KEYS.logoutFailed;
    throw new Error(message, { cause: error });
  }
}

async function signUp(authPort: AuthPort, email: string, password: string) {
  try {
    await authPort.signUp(email, password);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : AUTH_ERROR_KEYS.signUpFailed;
    throw new Error(message, { cause: error });
  }
}

const authentication = {
  login,
  loginWithGoogle,
  logout,
  signUp,
};

export default authentication;
