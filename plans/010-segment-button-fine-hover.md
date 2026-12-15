# 010 — Gate segment button hover behind a real pointer

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: LOW
- **Category**: Accessibility / conventions
- **Estimated scope**: 1 file, 1 class

## Problem

`SegmentButton` uses a bare `hover:` variant. On touch screens the hover colour
sticks after a tap. `AGENTS.md` requires hover styles to sit behind `fine-hover:`.

```tsx
// src/shared/components/PreferencesControls.tsx:27-29 — current
active
  ? "bg-surface text-foreground shadow-sm"
  : "text-muted hover:text-foreground",
```

## Target

```tsx
  : "text-muted fine-hover:hover:text-foreground",
```

## Repo conventions to follow

- `fine-hover:hover:` as in `src/shared/components/PreferencesControls.tsx:43`.

## Steps

1. Replace `hover:text-foreground` with `fine-hover:hover:text-foreground` at line 28.

## Boundaries

- Do NOT change anything else in the file.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check**: in DevTools device mode (touch), tap an inactive language or
  theme option: the label does not stay highlighted after the tap. On desktop
  the hover colour still works.
- **Done when**: `grep -rn "[^-]hover:" src --include=*.tsx` shows no ungated hover that moves or recolours.
