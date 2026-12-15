import { type MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSystem } from "@/system";
import { useTranslation } from "react-i18next";
import {
  menuConfig,
  type MenuItemConfig,
  findRouteByPath,
} from "@/config/menuConfig";
import { useAuthSession } from "@/shared/lib/auth/useAuthSession";
import { cn } from "@/shared/lib/utils/cn";

type Props = {
  onMenuItemClick: () => void;
};

function NavLink({
  item,
  active,
  label,
  onClick,
}: {
  item: MenuItemConfig;
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  const { router } = useSystem();
  const Icon = item.icon;
  const className = cn(
    "flex min-h-11 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-[15px] font-medium transition-colors",
    active
      ? "bg-fill text-foreground"
      : "text-muted fine-hover:hover:bg-fill fine-hover:hover:text-foreground",
  );
  const content = (
    <>
      <Icon className="size-5 shrink-0" strokeWidth={1.75} />
      <span>{label}</span>
    </>
  );

  if (item.link) {
    const href = item.link;

    return (
      <Link
        to={href}
        className={className}
        onClick={(event: MouseEvent<HTMLAnchorElement>) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          ) {
            return;
          }

          event.preventDefault();
          onClick();
          router.navigate(href);
        }}
      >
        {content}
      </Link>
    );
  }

  if (item.href) {
    return (
      <a
        href={item.href}
        target={item.target}
        rel={item.rel}
        className={className}
        onClick={onClick}
      >
        {content}
      </a>
    );
  }

  return <span className={className}>{content}</span>;
}

export default function Menu({ onMenuItemClick }: Props) {
  const { t } = useTranslation();
  const location = useLocation();
  const { user } = useAuthSession();
  const selectedKey = findRouteByPath(location.pathname)?.key ?? "home";
  const visibleItems = menuConfig.filter((item) => !item.isPrivate || user);

  return (
    <nav className="flex flex-col gap-1 p-3">
      {visibleItems.map((item) => (
        <NavLink
          key={item.key}
          item={item}
          active={selectedKey === item.key}
          label={t(item.labelKey)}
          onClick={onMenuItemClick}
        />
      ))}
    </nav>
  );
}
