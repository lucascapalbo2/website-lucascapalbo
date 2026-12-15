import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { applyResolvedThemeToDocument } from "@/shared/theme/applyTheme";
import {
  getSystemColorScheme,
  resolveThemePalette,
} from "@/shared/theme/resolveThemePalette";
import {
  type ColorScheme,
  type ColorSchemePreference,
  type ThemeConfig,
} from "@/shared/theme/types";
import { ColorSchemeContext } from "@/shared/theme/useColorScheme";

const STORAGE_KEY = "color-scheme-preference";

type Props = {
  children: ReactNode;
  theme: ThemeConfig;
};

export function ColorSchemeProvider({ children, theme }: Props) {
  const [preference, setPreferenceState] = useState<ColorSchemePreference>(
    () => {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark" || stored === "system") {
        return stored;
      }

      return "system";
    },
  );
  const [systemScheme, setSystemScheme] = useState<ColorScheme>(() =>
    getSystemColorScheme(),
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemScheme(event.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const resolvedScheme: ColorScheme =
    preference === "system" ? systemScheme : preference;

  const palette = useMemo(
    () => resolveThemePalette(theme, resolvedScheme),
    [theme, resolvedScheme],
  );

  useLayoutEffect(() => {
    applyResolvedThemeToDocument(palette, resolvedScheme);
  }, [palette, resolvedScheme]);

  const setPreference = (nextPreference: ColorSchemePreference) => {
    setPreferenceState(nextPreference);
    localStorage.setItem(STORAGE_KEY, nextPreference);
  };

  const value = useMemo(
    () => ({
      preference,
      resolvedScheme,
      palette,
      setPreference,
    }),
    [preference, resolvedScheme, palette],
  );

  return (
    <ColorSchemeContext.Provider value={value}>
      {children}
    </ColorSchemeContext.Provider>
  );
}
