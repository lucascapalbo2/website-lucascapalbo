# lucascapalbo.com

One page, four pieces of work and an email address. Portuguese at `/`, English at `/en/`.

An orange cable leaves the computer on the first sheet and plugs into each project on the way down. The last plug stops just short of the contact button and waits for the visitor.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # typecheck, bundle, then write both languages as finished HTML in build/
npm run lint
npm test
```

## Where things are

| Path | What it holds |
|------|---------------|
| `src/visit/pieces.ts` | The words of every sheet, in both languages |
| `src/visit/Visit.tsx`, `src/visit/visit.css` | The page |
| `src/visit/stage/` | The 3D: a file per object, plus the cable, the light and the visitor's hands |
| `src/visit/head.ts`, `src/visit/prerender.tsx` | Titles, link previews and the HTML each language ships with |
| `public/objects/` | Still images of the objects, for reduced motion and for browsers without WebGL |
| `openspec/changes/lucascapalbo-site/` | What the site has to do, and why |

## Add a project

1. Add a record to `src/visit/pieces.ts`, in Portuguese and English. The bar, the page and the cable pick it up.
2. Give it a colour next to the others in `src/visit/visit.css` and a line in `visit.objects` in the message files.
3. When it has an object, write it in `src/visit/stage/`, give it something to do when tapped (`tap` in `stage/prop.ts`), list it in `stage/index.ts` and save its still image as `public/objects/<id>.webp`. Until then the sheet works without one.
