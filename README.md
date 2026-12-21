# SV Alemannia Thalexweiler — svthalexweiler.de

Website and admin area for SV Alemannia Thalexweiler. A Vite + React 19 single-page app served by an Express 5 server backed by SQLite, with a browser-based admin for news, sponsors, Vorstand, and training.

## Quick start

Requires Node 22+.

```bash
npm ci --legacy-peer-deps
npm run dev          # Vite on http://localhost:4321 (proxies /api and /media to 4322)
```

To run the app locally with a seeded demo database, seed a local SQLite DB and media root, start the typed Express API on port 4322, then run the Vite dev server against it:

```bash
DB_PATH=/tmp/clubsoft-local/app.db MEDIA_ROOT=/tmp/clubsoft-local/media npm run seed:demo
PORT=4322 DB_PATH=/tmp/clubsoft-local/app.db MEDIA_ROOT=/tmp/clubsoft-local/media npm run dev:api
npm run dev          # in a second terminal
```

Vite proxies `/api` and `/media` to `http://localhost:4322`.

## Commands

```bash
npm run dev            # Vite dev server
npm run build          # Production build: SPA → dist/, server → dist-server/
npm run build:server   # Compile typed server to dist-server/
npm run dev:api        # Run the TypeScript API server with tsx
npm run preview        # Preview the production build
npm run serve          # Run server.ts with .runtime.env via tsx
npm run seed:demo      # Seed a local demo SQLite DB + media
npm run backfill       # One-time import of legacy fixture content
npm run typecheck      # TypeScript check (src/, server, tests, e2e)
npm test               # Vitest unit/browser tests
npm run test:coverage  # Vitest with coverage
npm run test:e2e       # Playwright e2e suite (boots its own Express server + temp DB)
npm run test:admin     # E2E including admin specs (seeds admin from ~/.credentials)
npm run verify         # Full gate: typecheck + coverage + e2e + merged coverage check
npm run verify:fast    # Faster gate: typecheck + coverage diff
```

## Project layout

- `src/` — React app: public pages/components, admin SPA under `src/admin/`, styles, utilities.
- `server.ts`, `server/` — typed Express server and API routes, SQLite migrations, auth, media pipeline, FuPa and Instagram proxies; compiled to `dist-server/` for production.
- `scripts/` — E2E wrapper, coverage tooling, local demo seed and legacy backfill scripts.
- `e2e/` — Playwright specs.
- `tests/unit/` — Server-side Vitest tests.
- `specs/` — User-facing behaviour specs: current behaviour at the top level, shipped features under `specs/shipped/`, unimplemented features under `specs/planned/`.
- `docs/adr/` — Architecture decision records.
- `infrastructure/` — Terraform for the EC2 host, backups, and Instagram token refresh Lambda; see `infrastructure/RUNBOOK.md`.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: typecheck and tests must pass, then GitHub Actions deploys to the EC2 instance via SSM (`/opt/clubsoft`, `docker compose up -d --build`). The Docker build compiles the SPA and server; production runs `node dist-server/server.js` in Docker Compose behind Traefik with Let's Encrypt. Runtime secrets live in `.runtime.env` on the host.

The separate `Coverage` workflow runs the full `npm run verify` on pushes and pull requests and publishes coverage summaries as artifacts.

See `AGENTS.md` for design reasoning and detailed technical conventions, and `docs/adr/` for architectural decisions.
