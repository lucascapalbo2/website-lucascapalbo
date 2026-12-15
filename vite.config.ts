/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { writeFileSync } from "node:fs";
import svgr from "vite-plugin-svgr";
import { defaultTheme } from "./src/shared/theme/defaultTheme.ts";
import { formatApplicationName } from "./src/shared/theme/formatApplicationName.ts";
import { applicationName } from "./src/config/constants.ts";
import { i18nConfig } from "./src/shared/i18n/config.ts";

const appName = formatApplicationName(applicationName);
const defaultManifest = i18nConfig.messages[i18nConfig.defaultLocale].manifest;

function writeManifest() {
  writeFileSync(
    path.resolve(import.meta.dirname, "public/manifest.json"),
    JSON.stringify(
      {
        name: appName,
        short_name: appName,
        description: defaultManifest.description,
        start_url: "/",
        background_color: defaultTheme.light.background,
        theme_color: defaultTheme.light.themeColor,
        display: "standalone",
        icons: [
          {
            src: "/favicon/favicon.svg",
            sizes: "any",
            type: "image/svg+xml",
          },
        ],
      },
      null,
      2,
    ),
  );
}

function appThemePlugin(): Plugin {
  return {
    name: "app-theme",
    transformIndexHtml(html) {
      return html
        .replace('<meta name="description" content="" />', `<meta name="description" content="${defaultManifest.description}" />`)
        .replace(
          /<meta name="theme-color" content="[^"]*" \/>/,
          `<meta name="theme-color" content="${defaultTheme.light.themeColor}" />`,
        )
        .replace(/<title>.*<\/title>/, `<title>${appName}</title>`);
    },
    configureServer() {
      writeManifest();
    },
    buildStart() {
      writeManifest();
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), svgr(), appThemePlugin()],
  base: "/",
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 3000,
  },
  build: {
    outDir: "./build",
    chunkSizeWarningLimit: 1000,
    sourcemap: false,
  },
  test: {
    environment: "jsdom",
    globals: true,
    passWithNoTests: true,
  },
});
