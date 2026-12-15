# 009 — Spinner keeps signalling "loading" under reduced motion

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: LOW
- **Category**: Accessibility
- **Estimated scope**: 1 file, 1 class

## Problem

With reduced motion the spinner stops completely and looks like a static icon,
so loading state is no longer communicated.

```tsx
// src/shared/components/ui/spinner.tsx:19 — current
"animate-spin text-muted motion-reduce:animate-none",
```

## Target

Replace rotation with a slow opacity pulse (opacity only, no movement):

```tsx
"animate-spin text-muted motion-reduce:animate-pulse",
```

Tailwind's `animate-pulse` is a 2s opacity keyframe loop.

## Repo conventions to follow

- Reduced motion keeps opacity and colour changes (`AGENTS.md` Motion section).

## Steps

1. Change `motion-reduce:animate-none` to `motion-reduce:animate-pulse` in `spinner.tsx:19`.

## Boundaries

- Do NOT change sizes or the non-reduced-motion animation.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check**: with reduced motion emulated, reload `/home`: the header
  spinner fades gently in and out and never rotates.
- **Done when**: no rotation under reduced motion, and the icon is never static.
