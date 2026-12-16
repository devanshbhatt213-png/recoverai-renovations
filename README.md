# RecoverAI Renovations

A working prototype for Canadian renovation contractors who lose warm leads after the quote goes out. The site pairs an interactive 3D product story with a local-first workspace for customers, quotations, follow-ups and message templates.

**Live site:** https://devanshbhatt213-png.github.io/recoverai-renovations/

## What is here

- **Landing page** with a procedural Three.js house, orbit controls, quote hotspots, a pinned follow-up blueprint, an interactive product demo, a before/after project visualiser and pricing.
- **Workspace** at `/#/app` with an overview ledger, customer records, quotation pipeline, follow-up list and four editable message templates.
- **Local data** in `localStorage` under `recoverai.renovations.v2`. The demo starts with Oakline Renovations in Toronto. All values are in Canadian dollars. Reset it from the workspace sidebar.
- **No backend, no AI API, no paid assets.** All geometry, textures and charts are generated in the browser.

## Stack

React 19, Vite, TypeScript, Tailwind CSS v4, Three.js, React Three Fiber, Motion, Lucide, Fontsource. Currency and dates use the `en-CA` locale and CAD.

## Run locally

```bash
bun install
bun run dev
```

Open the URL Vite prints, usually http://localhost:5173.

```bash
bun run typecheck
bun run build
```

The production build writes to `docs/`. `scripts/postbuild.mjs` adds `docs/.nojekyll`. The GitHub Actions workflow in `.github/workflows/deploy.yml` builds the site and deploys `docs/` to Pages on every push to `main`.

## Routes

The app uses `HashRouter` so GitHub Pages can serve deep links without rewrite rules.

- `/` landing page
- `/#/app` overview
- `/#/app/customers`
- `/#/app/quotations`
- `/#/app/follow-ups`
- `/#/app/messages`

## Notes

The workspace is a prototype. Data stays in the browser and is not sent anywhere. The 3D scenes pause when they are off screen and respect `prefers-reduced-motion`.
