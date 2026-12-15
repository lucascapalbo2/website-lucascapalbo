import { Home, FlaskConical, User, type LucideIcon } from "lucide-react";

export type MenuItemConfig = {
  key: string;
  icon: LucideIcon;
  labelKey: string;
  link?: string;
  href?: string;
  target?: string;
  rel?: string;
  isPrivate?: boolean;
  children?: MenuItemConfig[];
};

export const menuConfig: MenuItemConfig[] = [
  {
    key: "home",
    icon: Home,
    labelKey: "nav.home",
    link: "/home",
  },
  {
    key: "teste",
    icon: FlaskConical,
    labelKey: "nav.teste",
    link: "/teste",
    isPrivate: true,
  },
  {
    key: "profile",
    icon: User,
    labelKey: "nav.profile",
    link: "/me",
    isPrivate: true,
  },
];

export type RouteConfig = {
  key: string;
  path: string;
  isDynamic?: boolean;
};

export const routes: RouteConfig[] = [
  { key: "home", path: "/home" },
  { key: "teste", path: "/teste" },
  { key: "profile", path: "/me" },
];

export function findRouteByPath(pathname: string): RouteConfig | undefined {
  return routes.find(({ path, isDynamic }) => {
    if (isDynamic) {
      const dynamicPathRegex = new RegExp(
        `^${path.replace(/:\w+/g, "[^/]+")}$`,
      );
      return dynamicPathRegex.test(pathname);
    }
    return path === pathname;
  });
}
