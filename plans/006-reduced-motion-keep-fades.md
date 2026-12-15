# 006 — Under reduced motion, keep the fade and drop the movement

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 4 files, one class-string edit each

## Problem

`prefers-reduced-motion` should mean fewer and gentler animations, not none.
Four overlays use `motion-reduce:transition-none`, which also removes their
opacity fade, so they pop in and out. In the sheet, the reduced-motion branch
sets `transition-opacity` but only the translate states are neutralised and no
opacity start or end state exists, so nothing fades either.

```text
src/shared/components/ui/dialog.tsx:36        ... data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none
src/shared/components/ui/dropdown-menu.tsx:29 ... data-instant:transition-none data-starting-style:scale-[0.97] data-starting-style:opacity-0 motion-reduce:transition-none
src/shared/components/PreferencesControls.tsx:50 ... data-starting-style:scale-[0.97] data-starting-style:opacity-0 motion-reduce:transition-none
src/shared/components/ui/sheet.tsx:38          ... transition-transform duration-[280ms] ease-drawer motion-reduce:transition-opacity motion-reduce:data-ending-style:translate-x-0 motion-reduce:data-starting-style:translate-x-0
```

## Target

For dialog, dropdown and popover: replace `motion-reduce:transition-none` with
`motion-reduce:transition-opacity motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100`
(opacity still fades, 150ms by default from `duration-150`/`duration-200` kept
on the element; scale stays at 1).

For the sheet popup, add opacity states to the existing reduced-motion
classes:
`motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0`.

Keep `data-instant:transition-none` on the dropdown (it is for submenu
hand-offs, not reduced motion).

## Repo conventions to follow

- `motion-reduce:` utilities inline in the class string, matching
  `src/shared/components/ui/button.tsx:6` (keeps color/opacity, drops transform).

## Steps

1. Edit the four class strings as above. Change nothing else on those lines.

## Boundaries

- Do NOT change durations, curves or non-reduced-motion classes.
- Do NOT touch the overlay/backdrop classes (they already fade).
- Plan 008 also edits `sheet.tsx:38`; apply them together or re-read the line first.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check**: enable "Emulate CSS prefers-reduced-motion: reduce" in the
  DevTools Rendering panel. Open and close the login dialog, profile menu,
  preferences popover and (below 1024px) the mobile menu: each fades in and out
  with no scale or slide.
- **Done when**: with reduced motion, no overlay appears or disappears
  instantly, and none moves.
