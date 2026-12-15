import Logo from "@/diplomat/presentation/components/Common/Logo";
import { UserMenu } from "@/diplomat/presentation/components/Common/UserMenu";
import { PreferencesMenu } from "@/shared/components/PreferencesControls";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { useAuthSession } from "@/shared/lib/auth/useAuthSession";
import { useTranslation } from "react-i18next";
import { Menu } from "lucide-react";
import { layout } from "@/shared/theme/layout";

type Props = {
  text: string;
  onToggleHeader: () => void;
  onToggleMenu: () => void;
  navigate: (path: string) => void;
};

function initialFrom(name: string) {
  return name.charAt(0).toUpperCase();
}

export default function Header({
  text,
  onToggleHeader,
  onToggleMenu,
  navigate,
}: Props) {
  const { t } = useTranslation();
  const { user, loading } = useAuthSession();
  const displayName = user?.displayName || user?.email || "";

  return (
    <header
      className="chrome absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5"
      style={{ height: layout.headerHeight }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-full text-foreground transition-[transform,background-color] duration-150 ease-out-strong fine-hover:hover:bg-fill active:scale-[0.97] motion-reduce:transition-colors motion-reduce:active:scale-100"
          onClick={onToggleHeader}
          aria-label={t("common.menu")}
        >
          <Menu className="size-5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="flex min-w-0 items-center gap-3 text-left"
          onClick={() => navigate("/home")}
        >
          <Logo size={32} />
          <span className="truncate text-[17px] font-semibold tracking-[-0.02em] text-foreground">
            {text}
          </span>
        </button>
      </div>

      <div className="flex items-center gap-3">
        <PreferencesMenu />
        {loading ? (
          <Spinner />
        ) : user ? (
          <UserMenu
            avatarImage={user.photoURL || undefined}
            userName={displayName}
            userInitial={user.photoURL ? undefined : initialFrom(displayName)}
            onToggleMenu={onToggleMenu}
          />
        ) : (
          <Button size="sm" onClick={() => navigate("/login")}>
            {t("common.login")}
          </Button>
        )}
      </div>
    </header>
  );
}
