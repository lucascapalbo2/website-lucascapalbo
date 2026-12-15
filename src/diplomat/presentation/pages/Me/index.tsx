import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SpinnerOverlay } from "@/shared/components/ui/spinner";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/components/ui/avatar";
import { PreferencesSettings } from "@/shared/components/PreferencesControls";
import { useAuthSession } from "@/shared/lib/auth/useAuthSession";

function ProfileField({
  id,
  label,
  value,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} disabled placeholder={placeholder} />
    </div>
  );
}

function ProfilePhoto({ src, alt }: { src: string; alt: string }) {
  if (!src) {
    return null;
  }

  return (
    <Avatar className="size-20">
      <AvatarImage src={src} alt={alt} />
      <AvatarFallback />
    </Avatar>
  );
}

export default function Me() {
  const { t } = useTranslation();
  const { user, loading } = useAuthSession();

  if (loading) {
    return <SpinnerOverlay />;
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <Card>
        <CardHeader className="items-center text-center">
          <ProfilePhoto
            src={user?.photoURL ?? ""}
            alt={t("common.profileAlt")}
          />
          <CardTitle>{t("pages.me.title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProfileField
            id="displayName"
            label={t("pages.me.name")}
            value={user?.displayName ?? ""}
            placeholder={t("pages.me.namePlaceholder")}
          />
          <ProfileField
            id="email"
            label={t("pages.me.email")}
            value={user?.email ?? ""}
            placeholder={t("pages.me.emailPlaceholder")}
          />
          <VerifiedRow checked={Boolean(user?.emailVerified)}>
            {t("pages.me.emailVerified")}
          </VerifiedRow>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <PreferencesSettings />
        </CardContent>
      </Card>
    </div>
  );
}

function VerifiedRow({
  checked,
  children,
}: {
  checked: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <Checkbox id="emailVerified" checked={checked} disabled />
      <Label htmlFor="emailVerified">{children}</Label>
    </div>
  );
}
