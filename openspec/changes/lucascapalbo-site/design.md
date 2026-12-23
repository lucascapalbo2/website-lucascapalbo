# Design

## Context

The site is a new app. This repository stays the React backoffice template. See proposal.md for why the site exists. The specs in this change are the requirements: one public scroll, chapters in his voice, motion that is original.

The résumé is source material for the chapters. It is not the layout and not a list to render.

## Goals / Non-Goals

**Goals:**

- One document the visitor scrolls, with a stable bar and hash addresses for chapters.
- Chapters as data, so a new piece is a new record, not a new page type.
- Motion that stays on the scroll, the press, and an inspect surface that grows from the control that opened it.
- Depth that comes from the document itself.

**Non-Goals:**

- A WebGL world, a walkable scene, or a backdrop painted behind the type.
- Login, a CMS, a theme switch, a dashboard shell, or any change to the template app.
- Spanish, and a phone number on the page.
- Copying a reference site's objects, palette, or opening sentence.

## Decisions

### The app is a copy of the template, without git

The project path is `/Users/lucascapalbo/Documents/GitHub/website-lucascapalbo`. It is a file copy of `react-web-template` with no `.git` directory and no `node_modules`. This change already lives here. Do not initialize a repository. Do not copy the change back into the template.

Apply starts from this copy. Remove the backoffice shell (Firebase Auth, the sidebar, private routes) while building the document. Leave the original `react-web-template` repository untouched.

Alternative: scaffold a blank Vite app and throw the template away. Rejected. The copy is the starting point, so the stack and the UI pieces are already here.

### One document, hash addresses, no router

There is a single page. A chapter's address is a hash (`#nubank`, `#ajudme`, `#couvert`, `#antes`). The bar writes the hash and scrolls to that id along the page. A deep link loads the same document and scrolls after layout. Inspecting a chapter is local UI state on that chapter, not a second URL.

Alternative: React Router and paths like `/work/nubank`. Rejected. A path invites a page swap, and the visit has to descend inside one document.

### Stack is the document tools, not the template's app shell

Vite, React 19, TypeScript, Tailwind v4. No Firebase, no data-fetching client, no component kit that looks like a backoffice. Components are local.

Scroll-linked motion uses CSS scroll-driven animations. Press uses `:active`. The inspect surface sets `transform-origin` from the pressed control and animates with the Web Animations API so it can be interrupted. `prefers-reduced-motion: reduce` drops positional travel and keeps a short opacity fade, or no fade.

Alternative: a motion library for the whole page. Rejected for the scroll. Scroll-linked CSS does not re-render React every frame. Add a library only if the inspect surface cannot be interrupted with the Web Animations API.

Alternative: Three.js as the spatial layer. Rejected for this version. The spatial requirement is met by the sheets below. A later spatial layer would have to pass the specs' "no borrowed world" scenario, and it is not part of this design.

### Depth is the stack of sheets

Each chapter is a sheet in one vertical stack. Scroll moves from sheet to sheet. Overlap is the depth. There is no scene behind the type. The first sheet is the name and one line, before any job. Later sheets may ease in once the first time they enter view. Coming back to the name in the same session does not replay that entrance.

The page is light paper and one type pairing. There is no theme control. A dark theme would slide toward the look the specs forbid (dark field, glow).

Each sheet carries something that belongs to that piece of work. It is not a shared diorama, and it is not a lighthouse, a glass disc, or a numbered film slate.

### Chapters are records

One module per piece under the new app's content folder. A record has an id, a title, an opening sentence, a body, optional figures that appear after the opening, and the parts shown when the visitor inspects it. The title and the opening are plain sentences. They are not metrics. The bar is derived from these records plus the name and contact.

Copy exists in Portuguese (default) and English on the same record. The language control is a quiet item in the bar. It does not animate in.

Adding a piece means adding a record. The bar and the stack pick it up. No new route, no account.

### The bar and contact

The bar is fixed and short: the name (back to the top), the piece titles, and contact. It marks the chapter in view. It does not contain login, settings, or a sidebar.

Contact is the email and the LinkedIn profile from the résumé, on the first sheet or one action from the bar. No form. The phone number stays off the site.

### Press and inspect

A control scales down on pointer down, before the scroll starts. Under reduced motion it does not scale. The inspect surface grows from the control that opened it, already readable, and leaves toward that same control.

## Revision, 2026-12-22: a spatial layer

The owner asked for a page that is far more animated and in 3D. This replaces the "no WebGL world" non-goal and the "Three.js as the spatial layer" alternative above. The rest of the design stands.

- **One canvas, still one document.** The objects are drawn on a canvas that lies between the sheets and the words. Nothing is walked or driven. The page scrolls natively, and the words are ordinary HTML in front of the drawing.
- **The cable is the thread.** It leaves the computer on the first sheet and plugs into the object of each chapter, which works while the reader is there. The last plug stops short of the contact button until someone reaches for it.
- **Depth is still the stack of sheets.** With room for it, a chapter holds still while its object tells its part. On a phone nothing holds.
- **The name is the ground.** The computer stands on the surname and its cable runs behind the letters, so the first screen stops working under another name.
- **Records are still records.** A piece without an object still gets its sheet, its place in the bar and the cable passing by.
- **No motion, or no WebGL.** The same page with a still image of each object, and no held chapters.
- **An address per language.** `/` and `/en/` are both written as finished HTML at build time, so the words arrive before any script.

## Revision, 2026-12-22: his voice, and things to play with

The owner asked for texts that say more about him, and for more to discover without explaining it. The first line is now about the person and invites the reader to play with everything, so everything has to answer.

- **He is an enthusiast, not a founder.** The first line says he loves technology, code and AI. No text says he forgets things. Ajudme is there to show RAG, and Couvert a complete, published app with real users.
- **A drag turns an object, a tap uses it.** The cabinet opens a drawer and finds its twin, the notepad turns a page, the cloche serves another dish and the printer prints one more final version. A tap in the middle of a story finishes it.
- **The computer can be written on.** On the last sheet the words show on its screen, plug the last cable in and go into the body of the visitor's own email. On the first sheet they are only for fun.
- **The cable is a string.** It rings when the pointer crosses it.
- **It lives in São Paulo.** The first sheet shows the time there, and late at night the computer is sleepy.
- **Still no game.** No score, no collection, no hint that something was found. With reduced motion or without WebGL none of this is there, and nothing is missing.

## Risks / Trade-offs

- [The sheet stack still reads as a generic scrollytelling template] → Each sheet's object has to be specific to that work, and the first screen has to fail if the name is swapped. Check the first screen against the forbidden signatures before calling the visit done.
- [Scroll-driven animations are missing in a browser] → The same document renders as normal flow, with no positional travel. That matches the reduced-motion behavior.
- [A hash deep link scrolls before the sheets have height] → Scroll after layout, not on the first paint.
- [Copy slides back into a metric headline] → The opening field is a sentence. A check fails the build if a title or opening starts with a number.
- [The copied shell leaks into the visit] → The first product change removes Firebase Auth, the sidebar, and private routes. The original template repo is the untouched backup.

## Migration Plan

The move is done. This folder is the app. `react-web-template` no longer has this change, and it stays that way.

1. `npm install` here, then build the document on top of the copied template.
2. Do not create a git repository.

Hosting and DNS for the domain are not part of this migration.

## Open Questions

- The exact wording of the first line. Draft it in his voice during implementation and revise with him. The page structure does not depend on the sentence.
- Where the built site is hosted. It does not change the app.
