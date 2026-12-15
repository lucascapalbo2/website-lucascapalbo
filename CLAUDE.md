# CLAUDE.md — react-web-template

Instructions for AI coding assistants working in this repository.

## Project summary

Blank React 19 web app template: desktop/tablet layout, Firebase Auth, hexagonal architecture (diplomat pattern), Base UI + Tailwind v4, i18n (pt/en/es), light/dark/system theme. Not a product — a starter for dashboards and backoffice apps.

`AGENTS.md` is the same guide, including the 2026 stack choices and motion rules.

Sibling repo: `react-web-mobile-template` (mobile PWA, same design system).

## Commands

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # tsc + vite → build/
npm run lint
npm test
```

Always run `npm run build && npm run lint` before finishing non-trivial changes.

## Architecture (do not violate)

| Layer | Path | Responsibility |
|-------|------|----------------|
| Domain | `src/domain/` | Pure types/rules, no framework imports |
| Ports | `src/application/ports/` | Interfaces: AuthPort, HttpPort, StoragePort, RouterPort |
| Use cases | `src/application/use-cases/` | Orchestration (e.g. `authentication.ts`) |
| Adapters | `src/adapters/` | Firebase, Axios, localStorage implementations |
| Composition | `src/composition/` | `makeSystem`, `SystemProvider`, `useSystem` |
| Diplomat | `src/diplomat/presentation/` | React UI: pages, layout, components |
| Shared | `src/shared/` | i18n, theme, shadcn/ui, auth helpers |

Legacy re-exports (`protocols/`, `infra/`, `controllers/`, `factories/`, `@/system`) exist for compatibility — prefer new paths for new code.

### Dependency injection

- `App.tsx` memoizes Firebase app + `FirebaseAuthAdapter` + `makeSystem`
- Pages/components consume `useSystem()` or `useAuthSession()` — never instantiate Firebase directly in UI
- Web Google auth strategy: `"popup"` (see `FirebaseAuthAdapter` constructor in `App.tsx`)

## UI conventions

- **Use** Tailwind utilities + components from `src/shared/components/ui/` (Base UI primitives)
- **Do not** add Ant Design, styled-components, Less, Radix, Axios, SWR, or Ramda
- **Do not** hardcode colors — use theme tokens (`bg-surface`, `text-foreground`, `var(--color-primary)`, etc.)
- **Do not** hardcode user-facing strings — use `t('key')` from `react-i18next`; add keys to `pt.ts`, `en.ts`, `es.ts`
- Icons: `lucide-react`
- Toasts: `sonner` (`toast.success`, `<Toaster />` in App)
- Server state: TanStack Query (`QueryClientProvider` in `App.tsx`)
- HTTP: `FetchHttpClient` implementing `HttpPort`
- Page layout helpers: `src/shared/components/layout/page.tsx`
- Motion: transitions list exact properties, stay under 300ms, use `ease-out-strong` / `ease-in-out-strong`, press scale `0.97`, and `motion-reduce:` for transform. See `AGENTS.md`

## Theme

- Config: `src/shared/theme/defaultTheme.ts` → `config.theme`
- Provider: `ColorSchemeProvider` applies CSS variables at runtime
- Tailwind bridge: `src/index.css` `@theme inline` maps vars to utilities

## Routing

- Router: `src/app/routes.tsx` (lazy-loaded pages, `PrivateRoute` with `element` prop)
- Menu: `src/config/menuConfig.ts` (Lucide icons, i18n label keys)

## Config & naming

- App name: `src/config/constants.ts` → `applicationName`
- Environment config: `src/config/base.ts` + env-specific files; selected in `src/config/index.ts`

## Code style

- TypeScript strict; path alias `@/` → `src/`
- Minimal diffs — match existing patterns in the file you edit
- No over-abstraction (avoid one-off helpers)
- Comments only for non-obvious business logic

## Out of scope for agents

- Do not commit secrets (`.env`, Firebase keys in config are template placeholders — replace for production)
- Do not force-push `main`
- Do not add tests unless asked or they cover real behavior

## Key files

| Concern | File |
|---------|------|
| Bootstrap | `src/main.tsx`, `src/app/App.tsx` |
| Routes | `src/app/routes.tsx` |
| Auth adapter | `src/adapters/auth/FirebaseAuthAdapter.ts` |
| HTTP adapter | `src/adapters/http/FetchHttpClient.ts` |
| Auth use cases | `src/application/use-cases/authentication.ts` |
| Layout shell | `src/diplomat/presentation/layout/index.tsx` |
| i18n init | `src/shared/i18n/initI18n.ts` |
| Vite | `vite.config.ts` |
