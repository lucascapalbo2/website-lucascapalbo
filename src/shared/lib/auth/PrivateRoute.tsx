import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSystem } from "@/system";
import { useAuthSession } from "@/shared/lib/auth/useAuthSession";
import { Button } from "@/shared/components/ui/button";
import { SpinnerOverlay } from "@/shared/components/ui/spinner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

function SignedOutNotice() {
  const { t } = useTranslation();
  const { router } = useSystem();

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle>{t("errors.privateRoute.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={() => router.navigate("/login")}>
            {t("errors.privateRoute.action")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function PrivateRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuthSession();

  if (loading) {
    return <SpinnerOverlay />;
  }

  if (!user) {
    return <SignedOutNotice />;
  }

  return children;
}
