# 004 — Do not double-animate Home content that is already visible

- **Status**: DONE
- **Commit**: 3269978
- **Severity**: MEDIUM
- **Category**: Cohesion
- **Estimated scope**: 2 files (`src/shared/components/Reveal.tsx`, `src/index.css`), ~20 lines

## Problem

On `/home` the page transition rises the whole page 12px (`index.css:108-113`),
and the three `Reveal` blocks (`pages/Home/index.tsx:39,49,61`) then slide a
further 12px (`index.css:137-148`) even when they are in the first viewport.
The tiles move twice, which reads as jitter rather than one entrance.

```tsx
// src/shared/components/Reveal.tsx:29-30 — current
const ref = useRef<HTMLDivElement>(null);
const [shown, setShown] = useState(false);
```

```css
/* src/index.css:137-148 — current */
.reveal {
  opacity: 0;
  transform: translateY(12px);
  transition:
    opacity 240ms var(--ease-out-strong),
    transform 240ms var(--ease-out-strong);
}
.reveal[data-shown="true"] { opacity: 1; transform: none; }
```

## Target

Content that is inside the scroll container's visible area when `Reveal`
mounts renders in its final state (the page transition already animates it).
Only content below the fold reveals on scroll.

```tsx
// Reveal.tsx — add state and a layout effect
const [mode, setMode] = useState<"pending" | "initial" | "shown">("pending");

useLayoutEffect(() => {
  const node = ref.current;
  if (!node) return;

  const root = scrollParent(node);
  const bounds = root
    ? root.getBoundingClientRect()
    : { top: 0, bottom: window.innerHeight };
  const rect = node.getBoundingClientRect();

  if (rect.top < bounds.bottom * 0.92 && rect.bottom > bounds.top) {
    setMode("initial");
  }
}, []);
```
The existing observer effect only runs while `mode === "pending"` and sets
`"shown"` when it intersects. Render
`data-initial={mode === "initial" || undefined}` and
`data-shown={mode === "shown" || undefined}`, and apply `transitionDelay` only
when `mode === "shown"`.

```css
.reveal[data-initial] {
  opacity: 1;
  transform: none;
  transition: none;
}
```

## Repo conventions to follow

- Keep the existing reduced-motion branch (`Reveal.tsx:39-42`, `index.css:150-156`).
- Use `useLayoutEffect` (already imported in `ColorSchemeProvider.tsx`) so the
  decision happens before first paint and nothing flashes.

## Steps

1. Update `Reveal.tsx` as in Target (import `useLayoutEffect`; guard the
   observer effect with `mode !== "pending"` early return and add `mode` to the
   effect dependencies).
2. Add the `.reveal[data-initial]` rule next to the other `.reveal` rules.

## Boundaries

- Do NOT change durations, easing or the stagger `delay` prop.
- Do NOT touch `Home/index.tsx`.
- If the page has no scroll container (`scrollParent` returns null), the window
  fallback in Target applies; do not remove it.

## Verification

- **Mechanical**: `npm run build && npm run lint`.
- **Feel check**: at a tall window both tiles are in view: reload `/home` and
  navigate to it from the sidebar. Tiles arrive only with the page transition,
  with no second slide. At a short window (about 600px tall), the tiles and the
  paragraph below the fold still reveal on scroll with the 80ms stagger.
- **Done when**: no visible element moves twice on entering `/home`.
