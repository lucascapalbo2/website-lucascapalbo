# 001 — Make page transitions capture the new page

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: HIGH
- **Category**: Interruptibility / correctness
- **Estimated scope**: 2 files (`src/app/App.tsx`, delete `src/shared/lib/pageTransition.ts`), ~15 lines

## Problem

Every navigation goes through `withPageTransition`, which calls
`document.startViewTransition(() => flushSync(update))` where `update` is
`navigate(path)` from `createBrowserRouter`. With this router the DOM does not
commit inside that callback, so the browser captures the "new" snapshot before
the new route has rendered. Measured in the running app on login → home: when
the transition was ready the URL was `/home` but the screen still showed the
login dialog and no `header.chrome`. The animation plays on the old screen and
the new page then appears with a hard cut. Lazy pages make it worse because
their chunk is not yet loaded.

```ts
// src/shared/lib/pageTransition.ts:7-19 — current
export function withPageTransition(update: () => void) {
  if (
    prefersReducedMotion() ||
    typeof document.startViewTransition !== "function"
  ) {
    update();
    return;
  }

  document.startViewTransition(() => {
    flushSync(update);
  });
}
```

```tsx
// src/app/App.tsx:25-30 — current
const transitionNavigate = useCallback(
  (path: string) => {
    withPageTransition(() => navigate(path));
  },
  [navigate],
);
```

Side effect: under `prefers-reduced-motion` the wrapper skips the transition
entirely, so the reduced-motion fade in `src/index.css:127-135` (140ms
`page-fade-out` / `page-fade-in`) is dead code.

## Target

Use React Router's own view-transition support, which waits for the router
update before the browser captures the new state. React Router 7.18 supports
`navigate(path, { viewTransition: true })` (the option exists in
`node_modules/react-router/dist/development/index.d.mts`).

```tsx
// src/app/App.tsx — target
const transitionNavigate = useCallback(
  (path: string) => {
    void navigate(path, { viewTransition: true });
  },
  [navigate],
);
```

Reduced motion is then handled by the existing CSS fade in `index.css`, which
becomes live (movement dropped, opacity kept).

## Repo conventions to follow

- `AGENTS.md` / `CLAUDE.md`: page navigation goes through `router.navigate`
  from `useSystem()`, which is built from `transitionNavigate` in `App.tsx`.
  Do not change call sites.
- Page transition CSS (`.page-stage`, `::view-transition-*`) lives in
  `src/index.css:73-135`. Leave it as is.

## Steps

1. In `src/app/App.tsx`, replace the body of `transitionNavigate` as shown in
   Target.
2. Remove the import `import { withPageTransition } from "@/shared/lib/pageTransition";` from `src/app/App.tsx:3`.
3. Delete `src/shared/lib/pageTransition.ts`. First run
   `grep -rn "pageTransition\|withPageTransition" src` and confirm `App.tsx` was the only user.

## Boundaries

- Do NOT edit `src/index.css`, routes, layout or any page.
- Do NOT add dependencies.
- Do NOT add a manual `flushSync` anywhere.
- If `navigate` does not accept `viewTransition` in the installed version
  (TypeScript error on the option), STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run build && npm run lint` pass.
- **Feel check**: `npm run dev`, open `http://localhost:3000/home`.
  - Click the sidebar items: the outgoing page fades up and out (180ms) and the
    incoming page rises in (280ms) with the header and sidebar staying still.
  - Click "Entrar", then close the dialog: the home page animates in; there is
    no moment where the login dialog is shown with the header missing.
  - Repeat on a lazy page's first visit after a hard reload (`/me` while signed
    in): the transition still runs.
  - Set DevTools → Animations playback to 10% and confirm the new content is
    visible in the "new" layer from the first frame.
  - Toggle `prefers-reduced-motion` (Rendering panel): navigation now does a
    140ms fade with no vertical movement (previously no transition at all).
- **Done when**: no custom `startViewTransition` code remains, and slowed-down
  playback shows the new page, not the old one, in the entering layer.
