# Animation plans

Written from the `improve-animations` audit at commit `3269978`. Each plan is
self-contained; execute them in the order below.

| # | Title | Severity | Status |
|---|-------|----------|--------|
| 001 | [Make page transitions capture the new page](001-fix-page-transition-race.md) | HIGH | DONE |
| 002 | [Skip transition on same-page navigation](002-skip-same-page-transition.md) | HIGH | DONE |
| 003 | [Keep desktop sidebar open, then animate its toggle](003-sidebar-stay-open-and-animate.md) | HIGH | DONE |
| 004 | [Reveal skips above-the-fold content](004-reveal-skip-above-the-fold.md) | MEDIUM | DONE |
| 005 | [Theme switch in one frame](005-theme-switch-instant.md) | MEDIUM | DONE |
| 006 | [Reduced motion keeps fades](006-reduced-motion-keep-fades.md) | MEDIUM | DONE |
| 007 | [Auth modal: keep form, animate close](007-auth-modal-keep-form-and-animate-close.md) | MEDIUM | DONE |
| 008 | [Sheet closes faster than it opens](008-sheet-close-faster-than-open.md) | LOW | DONE |
| 009 | [Spinner pulses under reduced motion](009-spinner-reduced-motion-pulse.md) | LOW | DONE |
| 010 | [Segment button fine-hover](010-segment-button-fine-hover.md) | LOW | DONE |

## Order and dependencies

1. **001 → 002** (same function in `App.tsx`; 002 edits the result of 001).
2. **003** next; it is independent but changes how page navigation feels, so
   check it after 001.
3. **006 + 008** touch the same line in `sheet.tsx`; do them back to back.
4. **004, 005, 007, 009, 010** are independent and can run in any order or in
   parallel (no shared files).

Run `npm run build && npm run lint` after each plan.

## Not planned (missed opportunities, for later)

- Sliding active highlight in the sidebar (shared view-transition name).
- Sliding thumb for the language/theme segmented control.
- Delay the lazy-page spinner by about 300ms to avoid flashes.
- Check whether the page transition draws over the translucent header while scrolled.
