# Tasks

## 1. Starting point

- [x] 1.1 This folder is already a copy of the template, with no `.git` and no `node_modules`. Run `npm install`. Verify there is no `.git` directory, and do not create one. Verify `npm run build` exits 0 before changing the product.
- [x] 1.2 Verify `openspec status --change lucascapalbo-site` reports `/Users/lucascapalbo/Documents/GitHub/website-lucascapalbo` as root. Do not copy this change back into `react-web-template`.

## 2. Chapters

- [x] 2.1 Add one record per piece (`nubank`, `ajudme`, `couvert`, `antes`) in Portuguese and English, with a sentence title and an opening that is not a metric. Earlier career sits in `antes` as the start of the same thread. Verify a check fails when a title or opening starts with a digit, and passes for these four records.
- [x] 2.2 Draft the first line in both languages, a sentence only he would say. Verify the first screen shows the name and that line without scrolling, and shows no job list, technology list, or number.

## 3. The visit

- [x] 3.1 Render one scrolling stack of sheets from the records, with a fixed bar (name, piece titles, contact) and hash addresses. Verify a bar control scrolls to its sheet along the page, the hash matches the sheet, and the bar stays mounted the whole way. Verify `#couvert` on a fresh load scrolls to that sheet after layout, with no login.
- [x] 3.2 Put the résumé email and LinkedIn on the first sheet or one action from the bar. Verify both are reachable, there is no account form, and the phone number is absent.
- [x] 3.3 Open an inspect surface from the pressed chapter control, showing what the system does, who it serves, and its main parts, and dismiss it back to that sheet. Verify the surface grows from that control and leaves toward it.

## 4. Motion

- [x] 4.1 Scale a control on pointer down, before the scroll starts, and skip the scale under reduced motion. Verify the scale is visible on press and absent when `prefers-reduced-motion: reduce` is set.
- [x] 4.2 Move between sheets with the scroll. Under reduced motion, or when scroll-driven animations are unavailable, show the same document with a short fade or no travel. Verify no element translates in that mode.
- [x] 4.3 Let a later sheet ease in once, and do not replay the name when the visitor returns to the top. Verify a second visit to the name in the same session does not replay an entrance, and a sheet does not ease in again after it has been seen.
- [x] 4.4 Review the first screen against the forbidden signatures. Verify it is not a dark field with glow, mesh, and logos; not a painted coast; not glass discs; not numbered film slates; and not a scene with walk or drive controls.

## 5. Handoff

- [x] 5.1 Run `npm run build` in this folder and verify it exits 0. Leave `react-web-template` untouched.

## Workflow follow-up

- Archive the change after the visit has been reviewed in the browser.
- Hosting and DNS for lucascapalbo.com stay out of this change.
