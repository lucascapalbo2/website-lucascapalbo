import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Spinner } from "@/shared/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

type Props = {
  loading: boolean;
  isSignUp: boolean;
  onToggleSignUp: () => void;
  onAuthAction: (
    type: "login" | "signup" | "google",
    email?: string,
    password?: string,
  ) => void;
  loginError?: string | null;
  onCancel: () => void;
};

export default function AuthenticationModal({
  loading,
  isSignUp,
  onToggleSignUp,
  onAuthAction,
  loginError,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);

    if (!email.trim()) {
      setValidationError(t("auth.emailRequired"));
      return;
    }

    if (!password.trim()) {
      setValidationError(t("auth.passwordRequired"));
      return;
    }

    void onAuthAction(isSignUp ? "signup" : "login", email, password);
  };

  const errorMessage = loginError ?? validationError;

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md">
        <button
          type="button"
          className="absolute right-4 top-4 rounded-full p-1 text-muted transition-[transform,background-color,color] duration-150 ease-out-strong fine-hover:hover:bg-fill fine-hover:hover:text-foreground active:scale-[0.97] motion-reduce:active:scale-100"
          onClick={() => setOpen(false)}
          aria-label={t("common.close")}
        >
          <X className="size-4" />
        </button>

        <DialogHeader>
          <DialogTitle className="text-center">
            {isSignUp ? t("auth.createAccount") : t("auth.welcomeBack")}
          </DialogTitle>
        </DialogHeader>

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">{t("auth.email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t("auth.password")}</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              disabled={loading}
            />
          </div>
          <Button type="submit" fullWidth size="lg" disabled={loading}>
            {loading ? (
              <Spinner size="sm" className="text-surface" />
            ) : isSignUp ? (
              t("auth.signUp")
            ) : (
              t("auth.signIn")
            )}
          </Button>
        </form>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          size="lg"
          disabled={loading}
          onClick={() => onAuthAction("google")}
        >
          {isSignUp ? t("auth.signUpGoogle") : t("auth.signInGoogle")}
        </Button>

        <Button
          type="button"
          variant="link"
          fullWidth
          disabled={loading}
          onClick={onToggleSignUp}
        >
          {isSignUp ? t("auth.toggleToSignIn") : t("auth.toggleToSignUp")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
