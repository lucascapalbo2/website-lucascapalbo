import { type ThemeConfig } from "./types.ts";

const lightPalette = {
  background: "#f8f6ef",
  surface: "#ffffff",
  text: "#1d1d1f",
  textSecondary: "#6e6e73",
  border: "#e5e5ea",
  primary: "#1d1d1f",
  primaryHover: "#3a3a3c",
  muted: "#f2f2f7",
  accent: "#1d1d1f",
  error: "#ff3b30",
  themeColor: "#f8f6ef",
  shadowSm: "0 1px 2px rgba(0, 0, 0, 0.04)",
  shadowMd: "0 2px 12px rgba(0, 0, 0, 0.06)",
  shadowLg: "0 8px 32px rgba(0, 0, 0, 0.08)",
} as const;

const darkPalette = {
  background: "#000000",
  surface: "#1c1c1e",
  text: "#f5f5f7",
  textSecondary: "#98989d",
  border: "#38383a",
  primary: "#f5f5f7",
  primaryHover: "#e5e5ea",
  muted: "#2c2c2e",
  accent: "#f5f5f7",
  error: "#ff453a",
  themeColor: "#000000",
  shadowSm: "0 1px 2px rgba(0, 0, 0, 0.3)",
  shadowMd: "0 2px 12px rgba(0, 0, 0, 0.4)",
  shadowLg: "0 8px 32px rgba(0, 0, 0, 0.5)",
} as const;

export const defaultTheme: ThemeConfig = {
  light: lightPalette,
  dark: darkPalette,
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif',
  radiusSm: "10px",
  radiusMd: "16px",
};
