# 005 — Switch theme in one frame

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: MEDIUM
- **Category**: Cohesion
- **Estimated scope**: 1 file (`src/index.css`), delete ~15 lines

## Problem

When the theme changes, `body` fades its background and color over 180ms but
the header (`.chrome`), cards, sidebar and dialogs switch instantly, so the page
changes colour in two pieces. Lines 52-58 repeat the same rule inside a
reduced-motion media query and change nothing.

```css
/* src/index.css:47-58 — current */
  transition:
    background-color 180ms var(--ease-out-strong),
    color 180ms var(--ease-out-strong);
}

@media (prefers-reduced-motion: reduce) {
  body {
    transition:
      background-color 180ms var(--ease-out-strong),
      color 180ms var(--ease-out-strong);
  }
}
```

## Target

Remove the `body` transition and the duplicate media block. A theme switch is
rare and should land everywhere in the same frame, which is also how Apple's
own sites behave.

```css
body {
  margin: 0;
  overflow: hidden;
  font-family: var(--font-family);
  font-optical-sizing: auto;
  background: var(--color-background);
  color: var(--color-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

## Repo conventions to follow

- Component-level hover and press transitions list exact properties; this plan
  only removes a global one.

## Steps

1. In `src/index.css`, delete the two-line `transition` declaration from the
   `body` rule (lines 47-49).
2. Delete the `@media (prefers-reduced-motion: reduce) { body { ... } }` block
   (lines 52-58).

## Boundaries

- Do NOT add a crossfade or view transition for theme change in this plan.
- Do NOT touch `ColorSchemeProvider` or `applyTheme`.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check**: open the Preferences popover and switch Light ↔ Dark: header,
  sidebar, cards and background change in the same frame with no half-themed
  state. Buttons and menu items still ease their own hover colors.
- **Done when**: `grep -n "transition" src/index.css` shows no `body` rule.
