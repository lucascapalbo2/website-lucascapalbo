# React Web Template

Blank React/Vite template for desktop and tablet web apps. Firebase Auth, hexagonal architecture (diplomat pattern), Base UI + Tailwind CSS v4, i18n (pt/en/es), and dark mode.

Pair with [`react-web-mobile-template`](https://github.com/lucascapalbo2/react-web-mobile-template) for the mobile PWA counterpart.

## Stack

- React 19 + TypeScript 7 (`tsc`) with TypeScript 6 kept for ESLint
- Vite 8 (Rolldown)
- React Router 7 (`createBrowserRouter`)
- Firebase Auth 13 (email/password + Google popup)
- Tailwind CSS v4 + Base UI
- TanStack Query + Sonner
- Native `fetch` behind `HttpPort`
- i18next (pt, en, es)
- Vitest 5

Agent instructions: [`AGENTS.md`](AGENTS.md) and [`CLAUDE.md`](CLAUDE.md).

## Setup

```bash
npm install
npm run dev
```

Local app: `http://localhost:3000`

Firebase and theme config live in `src/config/` (base, staging, prod, preview, test), selected by hostname and `import.meta.env.MODE`. Rename the app via `src/config/constants.ts` (`applicationName`).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server (port 3000) |
| `npm run build` | Typecheck + production build → `build/` |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest |

## Routes

| Route | Access |
|-------|--------|
| `/home` | Public |
| `/login` | Public |
| `/teste`, `/me` | Authenticated |

Defined in [`src/app/routes.tsx`](src/app/routes.tsx).

## Architecture

Hexagonal / clean architecture inspired by the Nubank diplomat pattern:

```
src/
  domain/           — Pure rules (error keys, entities)
  application/
    ports/          — AuthPort, HttpPort, StoragePort, RouterPort
    use-cases/      — authentication, etc.
  adapters/         — Firebase, Axios, localStorage
  composition/      — SystemProvider, makeSystem, useSystem
  diplomat/         — UI (presentation/, http-client/)
  config/           — Environment, menu, constants
  shared/           — i18n, theme, shadcn/ui, auth helpers
  app/              — App shell and routes
```

Legacy paths (`protocols/`, `infra/`, `controllers/`, `factories/`, `@/system`) re-export from the layers above for compatibility.

### Theme & i18n

- Tokens in `src/shared/theme/defaultTheme.ts` (Apple-style neutrals, light/dark)
- Runtime CSS variables via `ColorSchemeProvider` → Tailwind utilities (`bg-surface`, `text-foreground`, …)
- User preference: light / dark / system (persisted in `localStorage`)
- Strings in `src/shared/i18n/messages/`

### UI

- UI primitives in `src/shared/components/ui/` (Base UI)
- Layout shell: collapsible sidebar (desktop) + sheet drawer (mobile breakpoint ≤1024px)
- Do not add Ant Design or styled-components — use Tailwind + existing primitives

## Deploy

### Azure Static Web Apps

- Build: `npm run build`
- Output: `build/`

### Vercel

- Build: `npm run build`
- Output: `build`
- SPA fallback via `vercel.json`

## Agent context

See [`AGENTS.md`](AGENTS.md) and [`CLAUDE.md`](CLAUDE.md).

## Related template

| Template | Best for |
|----------|----------|
| **react-web-template** (this repo) | Dashboards, backoffice, desktop/tablet |
| [react-web-mobile-template](https://github.com/lucascapalbo2/react-web-mobile-template) | Consumer apps, field apps, mobile PWA |

Both share the same design system, theme tokens, i18n keys, and hexagonal layout.
