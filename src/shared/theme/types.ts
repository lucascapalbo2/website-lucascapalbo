export type ColorScheme = "light" | "dark";
export type ColorSchemePreference = ColorScheme | "system";

export type ThemePalette = {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  primary: string;
  primaryHover: string;
  muted: string;
  accent: string;
  error: string;
  themeColor: string;
  shadowSm: string;
  shadowMd: string;
  shadowLg: string;
};

export type ThemeConfig = {
  light: ThemePalette;
  dark: ThemePalette;
  fontFamily: string;
  radiusSm: string;
  radiusMd: string;
};

export type ResolvedTheme = ThemePalette & {
  fontFamily: string;
  radiusSm: string;
  radiusMd: string;
};
