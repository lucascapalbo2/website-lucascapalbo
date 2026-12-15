import {
  type ColorScheme,
  type ResolvedTheme,
  type ThemeConfig,
} from "./types";

export function resolveThemePalette(
  theme: ThemeConfig,
  scheme: ColorScheme,
): ResolvedTheme {
  const palette = scheme === "dark" ? theme.dark : theme.light;

  return {
    ...palette,
    fontFamily: theme.fontFamily,
    radiusSm: theme.radiusSm,
    radiusMd: theme.radiusMd,
  };
}

export function getSystemColorScheme(): ColorScheme {
  if (typeof window === "undefined") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
