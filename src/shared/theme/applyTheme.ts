import {
  type ColorScheme,
  type ResolvedTheme,
} from "@/shared/theme/types";

export function themeToCssVariables(
  theme: ResolvedTheme,
): Record<string, string> {
  return {
    "--color-background": theme.background,
    "--color-surface": theme.surface,
    "--color-text": theme.text,
    "--color-text-secondary": theme.textSecondary,
    "--color-border": theme.border,
    "--color-primary": theme.primary,
    "--color-primary-hover": theme.primaryHover,
    "--color-fill": theme.muted,
    "--color-accent": theme.accent,
    "--color-error": theme.error,
    "--font-family": theme.fontFamily,
    "--radius-sm": theme.radiusSm,
    "--radius-md": theme.radiusMd,
  };
}

export function applyResolvedThemeToDocument(
  theme: ResolvedTheme,
  scheme: ColorScheme,
) {
  const root = document.documentElement;
  const variables = themeToCssVariables(theme);

  Object.entries(variables).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });

  root.style.colorScheme = scheme;
  root.dataset.theme = scheme;

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", theme.themeColor);
  }
}
