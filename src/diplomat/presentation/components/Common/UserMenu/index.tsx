import { LogOut, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthSession } from "@/shared/lib/auth/useAuthSession";
import { useSystem } from "@/system";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/components/ui/avatar";

type Props = {
  avatarImage?: string;
  userName: string;
  userInitial?: string;
  onToggleMenu: () => void;
};

export function UserMenu({
  avatarImage,
  userName,
  userInitial,
  onToggleMenu,
}: Props) {
  const { t } = useTranslation();
  const { router } = useSystem();
  const { logout } = useAuthSession();

  const handleLogout = async () => {
    try {
      await logout();
      router.navigate("/home");
    } catch (error) {
      console.error(error);
    } finally {
      onToggleMenu();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none transition-transform duration-150 ease-out-strong focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
        aria-label={t("common.profileAlt")}
      >
        <Avatar className="size-10">
          {avatarImage ? (
            <AvatarImage src={avatarImage} alt={t("common.profileAlt")} />
          ) : null}
          <AvatarFallback>
            {userInitial || <User className="size-4" />}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate">{userName}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            router.navigate("/me");
            onToggleMenu();
          }}
        >
          <User className="size-4" />
          {t("nav.profile")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void handleLogout()}>
          <LogOut className="size-4" />
          {t("common.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
