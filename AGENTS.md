# AGENTS.md — react-web-template

Instructions for coding agents working in this repository. `CLAUDE.md` mirrors the same rules.

## What this is

Blank React web template for dashboards and backoffice apps. Desktop and tablet layout, Firebase Auth, hexagonal architecture (diplomat pattern), Tailwind CSS v4, light/dark/system theme, i18n (pt/en/es). Not a product.

Sibling repo: `react-web-mobile-template`.

## Commands

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # tsc (TypeScript 7) + vite → build/
npm run lint
npm test               # Vitest; passes with no test files
```

Run `npm run build && npm run lint` before finishing non-trivial changes.

## Stack

| Concern | Choice | Why |
| --- | --- | --- |
| UI | React 19 | Current stable React |
| Bundler | Vite 8 (Rolldown + Oxc) | Current Vite major |
| Types | TypeScript 7 for `tsc`, TypeScript 6 for ESLint | TypeScript 7 has no programmatic API yet. `typescript` is aliased to `@typescript/typescript6` so typescript-eslint keeps working. `@typescript/native` provides the TypeScript 7 `tsc` binary |
| Routing | React Router 7 | Already the app router; no gain in swapping it |
| Auth | Firebase 13, modular API | Popup Google auth on web |
| Primitives | Base UI (`@base-ui/react`) | shadcn default since 2026. Replaces Radix |
| Server state | TanStack Query | Replaces SWR |
| HTTP | `FetchHttpClient` on `HttpPort` | Native fetch. Replaces Axios |
| Config merge | `src/config/mergeDeepRight.ts` | Replaces Ramda, which was used once |
| Styles | Tailwind CSS v4 | Theme tokens, no hardcoded colors |
| i18n | i18next 27 | Runtime locale switch (pt/en/es) |
| Toasts | Sonner | |
| Icons | lucide-react | |
| Tests | Vitest 5 | |
| Lint | ESLint 10 | |

Do not add Axios, SWR, Ramda, Radix, Ant Design, styled-components, or Less.

`src/infra/axiosHttpClient.ts` re-exports `FetchHttpClient` as `AxiosHttpClient` so old imports keep compiling. New code imports `FetchHttpClient`.

## Architecture (do not violate)

| Layer | Path | Responsibility |
| --- | --- | --- |
| Domain | `src/domain/` | Pure types/rules, no framework imports |
| Ports | `src/application/ports/` | AuthPort, HttpPort, StoragePort, RouterPort |
| Use cases | `src/application/use-cases/` | Orchestration |
| Adapters | `src/adapters/` | Firebase, fetch, localStorage |
| Composition | `src/composition/` | `makeSystem`, `SystemProvider`, `useSystem` |
| Diplomat | `src/diplomat/presentation/` | React UI |
| Shared | `src/shared/` | i18n, theme, UI primitives, auth helpers |

Legacy re-exports (`protocols/`, `infra/`, `controllers/`, `factories/`, `@/system`) exist for compatibility. Prefer the new paths.

### Dependency injection

- `App.tsx` memoizes the Firebase app, `FirebaseAuthAdapter`, and `makeSystem`
- Pages use `useSystem()` or `useAuthSession()`. Never construct Firebase in UI
- Web Google auth strategy is `"popup"` (`FirebaseAuthAdapter` in `App.tsx`)
- `QueryClientProvider` wraps the tree in `App.tsx`

## UI

- Tailwind utilities + components in `src/shared/components/ui/`
- Colors come from theme tokens (`bg-surface`, `text-foreground`, `var(--color-primary)`)
- User-facing strings go through `t('key')`. Add keys to `pt.ts`, `en.ts`, and `es.ts`
- Page layout helpers: `src/shared/components/layout/page.tsx`
- Toasts: `toast.success` from `sonner`. `<Toaster />` is already in `App`

### Motion

- UI motion stays under 300ms. Press feedback is 150ms. Menus and dialogs are 150–200ms
- Enter and exit use `ease-out-strong` (`cubic-bezier(0.23, 1, 0.32, 1)`). On-screen movement such as the sidebar uses `ease-in-out-strong`
- List the properties in `transition`. Do not use `transition: all`
- Pressable controls use `active:scale-[0.97]`. Nothing enters from `scale(0)`; popups start at `scale(0.97)` with opacity 0
- Popovers scale from `var(--transform-origin)`. Dialogs stay centered
- Base UI exposes `data-starting-style` and `data-ending-style`. Use those for enter/exit, not keyframes, so the motion can reverse mid-way
- Hover styles that move or recolor go behind `fine-hover:` (`@media (hover: hover) and (pointer: fine)`)
- `prefers-reduced-motion` keeps color changes and drops transform motion (`motion-reduce:`)

## Theme and routing

- Tokens: `src/shared/theme/defaultTheme.ts`, applied by `ColorSchemeProvider`
- Tailwind bridge: `src/index.css` `@theme inline`
- Routes: `src/app/routes.tsx`
- Menu: `src/config/menuConfig.ts`

## Config

- App name: `applicationName` in `src/config/constants.ts`
- Environment files in `src/config/`, selected in `src/config/index.ts`
- Vite config imports use explicit `.ts` extensions and `import.meta.dirname`, so Vite's native config loader can load them

## Code style

- TypeScript strict. Path alias `@/` → `src/`
- Small diffs. Match the file you are editing
- No one-off helpers
- Comments only for non-obvious business logic
- When rethrowing, pass `{ cause: error }` (`preserve-caught-error`)

## Out of scope

- Do not commit secrets. Firebase keys in config are template placeholders
- Do not force-push `main`
- Do not add tests unless asked, or unless they cover real behavior

## Skills in this repo

Design and motion skills live in `.agents/skills/`. For interface work, follow `emil-design-eng` first: decide whether something should animate, then purpose, easing, and duration. Use `apple-design` for gesture, material, and type. Use `animation-performance` before animating anything that is not `transform` or `opacity`.

## Key files

| Concern | File |
| --- | --- |
| Bootstrap | `src/main.tsx`, `src/app/App.tsx` |
| Routes | `src/app/routes.tsx` |
| Auth adapter | `src/adapters/auth/FirebaseAuthAdapter.ts` |
| HTTP adapter | `src/adapters/http/FetchHttpClient.ts` |
| Auth use cases | `src/application/use-cases/authentication.ts` |
| Layout shell | `src/diplomat/presentation/layout/index.tsx` |
| i18n init | `src/shared/i18n/initI18n.ts` |
| Vite | `vite.config.ts` |
