import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSystem } from "@/system";
import { useAuthSession } from "@/shared/lib/auth/useAuthSession";
import { isTranslationKey } from "@/shared/i18n/errorKeys";
import { HomePage } from "@/app/lazyPages";
import AuthenticationModal from "@/diplomat/presentation/components/AuthenticationModal";

function messageFrom(error: unknown, fallback: string) {
  if (error instanceof Error && isTranslationKey(error.message)) {
    return error.message;
  }

  return fallback;
}

export default function Auth() {
  const { t } = useTranslation();
  const { router } = useSystem();
  const { user, login, loginWithGoogle, signUp } = useAuthSession();
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.navigate("/home");
    }
  }, [router, user]);

  const handleAuthAction = async (
    type: "login" | "signup" | "google",
    email?: string,
    password?: string,
  ) => {
    try {
      setLoading(true);
      setError(null);

      if (type === "google") {
        await loginWithGoogle();
      } else if (type === "login" && email && password) {
        await login(email, password);
      } else if (type === "signup" && email && password) {
        await signUp(email, password);
        setIsSignUp(false);
      }

      router.navigate("/home");
    } catch (authError) {
      const message = messageFrom(authError, t("pages.auth.fallbackError"));
      setError(t(message, { defaultValue: message }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <HomePage />
      <AuthenticationModal
        loading={loading}
        isSignUp={isSignUp}
        onToggleSignUp={() => setIsSignUp((current) => !current)}
        onAuthAction={handleAuthAction}
        loginError={error}
        onCancel={() => router.navigate("/home")}
      />
    </>
  );
}
