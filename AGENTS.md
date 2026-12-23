# AGENTS.md — lucascapalbo.com

Instructions for coding agents working in this repository. `CLAUDE.md` loads this file, so change the rules here.

## What this is

A personal portfolio: one scrolling page with four pieces of work and an email address. Portuguese at `/`, English at `/en/`. An orange cable leaves the computer on the first sheet and plugs into the 3D object of each project on the way down.

There is no router, login, backend, theme switch or analytics. What the site has to do, and why, is in `openspec/changes/lucascapalbo-site/`.

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # typecheck, bundle, then write both languages as finished HTML in build/
npm run lint
npm test
```

Run `npm run build && npm run lint && npm test -- --run` before finishing non-trivial changes. A push to `main` starts the Azure deploy in `.github/workflows/deploy.yml`.

## Stack

React 19, TypeScript strict, Vite 8, Tailwind CSS v4, three.js, i18next, lucide-react, Vitest, ESLint 10.

- `typescript` is aliased to TypeScript 6 because typescript-eslint needs its API. `@typescript/native` provides the TypeScript 7 `tsc`.
- Do not add an animation, component, state or 3D wrapper library. The page needs none of them.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/visit/pieces.ts` | The words of every sheet, in both languages |
| `src/visit/contact.ts` | Email and LinkedIn |
| `src/visit/Visit.tsx`, `src/visit/visit.css` | The page and its styles, colours included |
| `src/visit/stage/index.ts` | The 3D scene: renderer, loading order, frame loop |
| `src/visit/stage/prop.ts` | What every object receives and returns |
| `src/visit/stage/{computer,catalog,notebook,table,printer,floppy}.ts` | One file per object |
| `src/visit/stage/{cables,route,thread,tube}.ts` | The cable |
| `src/visit/stage/{face,mind,letters}.ts` | The computer: its face, its moods and what is written on it |
| `src/visit/stage/hands.ts` | What the mouse, the finger and the keyboard do |
| `src/visit/head.ts`, `src/visit/address.ts`, `src/visit/prerender.tsx` | Titles, link previews, addresses and the HTML of each language |
| `src/shared/i18n/messages/` | Labels and image descriptions |
| `public/objects/` | Still images of the objects |
| `public/staticwebapp.config.json` | Hosting rules: public access, caching, security headers |
| `vite.config.ts` | Also writes `public/manifest.json`, the finished HTML and the security policy hash |

`README.md` has the steps to add a project. The ids are also listed in the `Piece` type and in `voice.test.ts`.

## Words

- Text about the work goes in `pieces.ts`, in `pt` and `en`. Labels go through `t("visit.…")`, with the key in `types.ts`, `pt.ts`, `en.ts` and `es.ts`. The page offers no Spanish.
- A title or opening never starts with a digit. `voice.ts` enforces it.
- He comes across as someone who loves technology, code and AI. The text never says he forgets things and never sounds like a founder's pitch.
- The email and LinkedIn are public. The phone number stays out of the repository.

## Things that must keep working

- The name and the line under it are visible without scrolling, at every size.
- Words stay legible and in front of everything that moves.
- Every object does something of its own when tapped, again and again, and the button under it does the same from the keyboard. Nothing on the page explains it.
- What is written on the last computer goes into the visitor's own email app. The page stores and sends nothing.
- The page is complete without JavaScript, without WebGL and with reduced motion. The still images stand in for the 3D, and nothing travels.
- Nothing makes the page scroll sideways.
- The bar stays in place, and `#nubank`, `#ajudme`, `#couvert` and `#antes` open the right sheet.
- Switching language keeps the reader's place.
- Focus returns to the button that opened a panel when the panel closes.

## Motion

- Interface motion stays under 300ms and uses `--ease-out-strong` (`cubic-bezier(0.23, 1, 0.32, 1)`). Press feedback is 150ms at `scale(0.97)`, on pointer down.
- List the properties in `transition`. Do not use `transition: all`, and nothing enters from `scale(0)`.
- Hover styles go behind `@media (hover: hover) and (pointer: fine)`.
- 3D motion follows the scroll or a spring, so it can turn back halfway.
- The entrance of the name plays once per session.

## 3D

- Objects are built in code. There are no model files to load.
- An object joins the scene only after `prepare()` has compiled it, one at a time, nearest first. Building one inside the frame loop freezes the first visit.
- When an object changes its look, render its still image in `public/objects/` again.

## Code style

- Path alias `@/` → `src/`. `vite.config.ts` and the files it imports use explicit `.ts` extensions.
- Small diffs. Match the file you are editing. No one-off helpers.
- Colours come from the tokens in `visit.css`.
- Comments only for what the code cannot say.

## Out of scope

- Do not commit secrets.
- Do not force-push `main`.
- Do not add tests unless asked, or unless they cover real behaviour.

## Skills in this repo

Design and motion skills live in `.agents/skills/`. For interface work, follow `emil-design-eng` first. Use `apple-design` for gestures, materials and type, and `animation-performance` before animating anything other than `transform` or `opacity`.
