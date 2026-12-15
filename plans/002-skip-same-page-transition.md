# 002 — Do not animate navigation to the page you are already on

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: HIGH
- **Category**: Purpose & frequency
- **Estimated scope**: 1 file (`src/app/App.tsx`), 3 lines
- **Depends on**: 001 (edit the version of `transitionNavigate` that plan 001 produces)

## Problem

Clicking the logo while already on `/home` (`Header/index.tsx:49`
`onClick={() => navigate("/home")}`) or the current sidebar item runs a full
page transition, so the page fades and slides into itself. Verified in the
running app: a transition fired with identical before/after content. Menu and
logo clicks are among the most frequent actions, and motion with no state
change has no purpose.

```tsx
// src/app/App.tsx — after plan 001
const transitionNavigate = useCallback(
  (path: string) => {
    void navigate(path, { viewTransition: true });
  },
  [navigate],
);
```

## Target

```tsx
const transitionNavigate = useCallback(
  (path: string) => {
    if (path === window.location.pathname) {
      return;
    }

    void navigate(path, { viewTransition: true });
  },
  [navigate],
);
```

`window.location.pathname` is read at call time on purpose. Do not use
`useLocation()` in `App`: it would recreate `transitionNavigate` and the whole
`system` on every navigation.

## Repo conventions to follow

- Keep early returns with braces, matching `src/shared/components/Reveal.tsx:35-37`.

## Steps

1. Apply the Target code in `src/app/App.tsx`.

## Boundaries

- Do NOT touch Header, Menu or any call site.
- Do NOT add `useLocation` to `App`.
- If plan 001 is not applied yet, STOP and apply it first.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check**: on `/home`, click the logo and the "home" sidebar item: nothing
  animates and nothing flickers. Click another item: it transitions as before.
- **Done when**: same-path navigation produces no view transition (in the
  console, `document.getAnimations()` is empty right after the click).
