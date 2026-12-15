# 003 — Keep the desktop sidebar open on navigation, then animate its toggle

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: HIGH
- **Category**: Missed opportunity / behavior
- **Estimated scope**: 1 file (`src/diplomat/presentation/layout/index.tsx`), ~15 lines

## Problem

1. The desktop sidebar snaps between `w-[260px]` and `w-0` with no motion.
   `AGENTS.md` says on-screen movement such as the sidebar uses
   `ease-in-out-strong`; that token (`src/index.css:17`) is used nowhere.
2. `closeMenu` is passed to the desktop `Menu`, so **the sidebar collapses on
   every navigation click**. It is also passed to `Header` as `onToggleMenu`,
   which `UserMenu` calls after "profile" and "logout". Animating the width
   before fixing this would make the sidebar animate closed on top of every
   page transition.

```tsx
// src/diplomat/presentation/layout/index.tsx:45-46 — current
const closeMenu = () => setMenuOpen(false);
const toggleMenu = () => setMenuOpen((current) => !current);
```

```tsx
// :65-78 — current
<aside
  className={cn(
    "shrink-0 overflow-hidden bg-surface",
    menuOpen ? "w-[260px] border-r border-border" : "w-0",
  )}
>
  <div className="w-[260px]" style={{ paddingTop: layout.headerHeight }}>
    <Menu onMenuItemClick={closeMenu} />
  </div>
</aside>
```

## Target

Behavior first: only the mobile sheet closes on navigation.

```tsx
const closeMobileMenu = () => {
  if (isMobile) {
    setMenuOpen(false);
  }
};
const toggleMenu = () => setMenuOpen((current) => !current);
```
Use `closeMobileMenu` for `Header`'s `onToggleMenu`, for the `Menu` inside the
`Sheet`, and for the desktop `Menu`.

Then motion. Animating `width` is a layout property; it is acceptable here only
because the toggle is occasional (user-initiated, a few times per session), the
inner content has a fixed `w-[260px]` so nothing inside reflows, and a pushing
sidebar must reflow the page anyway. Keep it to 240ms:

```tsx
<aside
  inert={!menuOpen}
  className={cn(
    "shrink-0 overflow-hidden bg-surface transition-[width] duration-[240ms] ease-in-out-strong motion-reduce:transition-none",
    menuOpen ? "w-[260px] border-r border-border" : "w-0",
  )}
>
```

`inert` stops the collapsed links from being tabbable (React 19 accepts the
boolean). The `border-r` still switches instantly; acceptable at 1px.

## Repo conventions to follow

- Motion rules: `AGENTS.md` "Motion" section (list exact properties, under
  300ms, `motion-reduce:` for movement).
- Exemplar of listed properties + token: `src/shared/components/ui/button.tsx:6`.

## Steps

1. Replace `closeMenu` with `closeMobileMenu` as above and update its three
   uses (Header prop `onToggleMenu`, Sheet `Menu`, desktop `Menu`).
2. Add the transition classes and `inert={!menuOpen}` to the `aside`.

## Boundaries

- Do NOT change `Sheet`, `Menu` or `Header`.
- Do NOT animate `max-width`, `margin` or `grid-template-columns`.
- Do NOT add dependencies.
- If `inert` causes a TypeScript error, STOP and report.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check** at a width above 1024px:
  - Click sidebar items and the profile menu actions: the sidebar stays open.
  - Click the hamburger: the sidebar glides shut in about 240ms and the main
    content follows without text jumping; click again mid-way: it reverses from
    where it is, no restart.
  - Tab through the page with the sidebar collapsed: focus skips the links.
  - Below 1024px: the sheet still closes after tapping an item.
  - Reduced motion: the toggle is instant.
- **Done when**: no navigation closes the desktop sidebar, and the toggle uses
  `ease-in-out-strong`.
