# 008 — Mobile menu closes faster than it opens

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: LOW
- **Category**: Interruptibility / timing
- **Estimated scope**: 1 file, 1 class added

## Problem

The sheet popup uses the same 280ms in both directions. The system's response
(closing after a tap on a menu item) should snap; the deliberate phase (opening)
can take longer.

```text
src/shared/components/ui/sheet.tsx:38 — current
"fixed z-50 flex h-full w-[260px] flex-col border-border bg-surface shadow-lg outline-none transition-transform duration-[280ms] ease-drawer motion-reduce:transition-opacity ..."
```

## Target

Add `data-ending-style:duration-200` to that class string. Opening stays at
280ms with `ease-drawer` (`cubic-bezier(0.32, 0.72, 0, 1)`); closing takes
200ms with the same curve. The backdrop is already 200ms.

## Repo conventions to follow

- Data-attribute variants for enter/exit, as already used in this file
  (`data-ending-style:-translate-x-full`).

## Steps

1. Insert `data-ending-style:duration-200` after `duration-[280ms]` in `sheet.tsx:38`.

## Boundaries

- Do NOT change the open duration or curve.
- Plan 006 also edits `sheet.tsx:38`; re-read the line before editing.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check** below 1024px: open the menu, tap an item: the sheet leaves
  noticeably quicker than it arrived and finishes with the backdrop. Tap the
  hamburger twice quickly: the sheet reverses from where it is.
- **Done when**: closing takes about 200ms in the Animations panel.
