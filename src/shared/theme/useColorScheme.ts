import { createContext, useContext } from "react";
import {
  type ColorScheme,
  type ColorSchemePreference,
  type ResolvedTheme,
} from "@/shared/theme/types";

export type ColorSchemeContextValue = {
  preference: ColorSchemePreference;
  resolvedScheme: ColorScheme;
  palette: ResolvedTheme;
  setPreference: (preference: ColorSchemePreference) => void;
};

export const ColorSchemeContext =
  createContext<ColorSchemeContextValue | null>(null);

export function useColorScheme() {
  const context = useContext(ColorSchemeContext);

  if (!context) {
    throw new Error("useColorScheme must be used within ColorSchemeProvider");
  }

  return context;
}
