/// <reference types="vitest/config" />
import { defineConfig, runnerImport, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { defaultTheme } from "./src/shared/theme/defaultTheme.ts";
import { applicationName } from "./src/config/constants.ts";
import { i18nConfig } from "./src/shared/i18n/config.ts";
import { addresses } from "./src/visit/address.ts";
import { head, tags } from "./src/visit/head.ts";

const defaultManifest = i18nConfig.messages[i18nConfig.defaultLocale].manifest;

function writeManifest() {
  writeFileSync(
    path.resolve(import.meta.dirname, "public/manifest.json"),
    JSON.stringify(
      {
        name: applicationName,
        short_name: applicationName,
        description: defaultManifest.description,
        start_url: "/",
        background_color: defaultTheme.light.background,
        theme_color: defaultTheme.light.themeColor,
        display: "browser",
        icons: [
          { src: "/favicon/favicon.svg", sizes: "any", type: "image/svg+xml" },
          { src: "/favicon/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/favicon/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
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
    transformIndexHtml: (html) => html.replace("<!--head-->", head("pt")),
    configureServer() {
      writeManifest();
    },
    buildStart() {
      writeManifest();
    },
  };
}

const alias = { "@": path.resolve(import.meta.dirname, "./src") };

/** Writes the page in each language as finished HTML, so the words are there before any script, or without one. */
function prerender(): Plugin {
  let out = "";
  return {
    name: "prerender",
    apply: "build",
    configResolved({ root, build }) {
      out = path.resolve(root, build.outDir);
    },
    async closeBundle() {
      const { module } = await runnerImport<{ render(locale: string): string }>(
        path.resolve(import.meta.dirname, "src/visit/prerender.tsx"),
        { configFile: false, resolve: { alias } },
      );
      const shell = readFileSync(path.join(out, "index.html"), "utf8");
      // The security policy allows the one inline script by its hash, whatever that script says.
      const rules = path.join(out, "staticwebapp.config.json");
      const script = createHash("sha256").update(shell.match(/<script>([^]*?)<\/script>/)![1]).digest("base64");
      writeFileSync(rules, readFileSync(rules, "utf8").replace("'inline'", `'sha256-${script}'`));
      for (const locale of ["pt", "en"] as const) {
        const page = path.join(out, addresses[locale], "index.html");
        mkdirSync(path.dirname(page), { recursive: true });
        writeFileSync(
          page,
          shell
            .replace(head("pt"), () => head(locale))
            .replace(/<html lang="[^"]*">/, `<html lang="${tags[locale]}">`)
            .replace('<div id="root"></div>', () => `<div id="root">${module.render(locale)}</div>`),
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), appThemePlugin(), prerender()],
  base: "/",
  resolve: { alias },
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
