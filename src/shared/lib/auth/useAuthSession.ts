import { useCallback, useEffect, useMemo, useState } from "react";
import { type AuthUser } from "@/application/ports/AuthPort";
import authentication from "@/application/use-cases/authentication";
import { useSystem } from "@/composition/useSystem";

export function useAuthSession() {
  const { authClient } = useSystem();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const unsubscribe = authClient.observeAuthState((nextUser) => {
      if (active) {
        setUser(nextUser);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authClient]);

  const login = useCallback(
    async (email: string, password: string) => {
      await authentication.login(authClient, email, password);
    },
    [authClient],
  );

  const loginWithGoogle = useCallback(async () => {
    await authentication.loginWithGoogle(authClient);
  }, [authClient]);

  const signUp = useCallback(
    async (email: string, password: string) => {
      await authentication.signUp(authClient, email, password);
    },
    [authClient],
  );

  const logout = useCallback(async () => {
    await authentication.logout(authClient);
  }, [authClient]);

  return useMemo(
    () => ({
      user,
      loading,
      login,
      loginWithGoogle,
      signUp,
      logout,
      authClient,
    }),
    [user, loading, login, loginWithGoogle, signUp, logout, authClient],
  );
}
