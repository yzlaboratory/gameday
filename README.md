# SV Alemannia Thalexweiler — svthalexweiler.de

Website and admin area for SV Alemannia Thalexweiler. A Vite + React 19 single-page app served by an Express 5 server backed by SQLite, with a browser-based admin for news, sponsors, Vorstand, and training.

## Quick start

Requires Node 22+.

```bash
npm ci --legacy-peer-deps
npm run dev          # Vite on http://localhost:4321 (proxies /api and /media to 4322)
```

To run the app locally with a seeded demo database, start the Express server against a local SQLite DB and media root, then point the Vite dev server at it:

```bash
DB_PATH=/tmp/clubsoft-local/app.db MEDIA_ROOT=/tmp/clubsoft-local/media node scripts/seed-local-demo.mjs
PORT=4322 DB_PATH=/tmp/clubsoft-local/app.db MEDIA_ROOT=/tmp/clubsoft-local/media node server.mjs
```

Vite proxies `/api` and `/media` to `http://localhost:4322`.

## Commands

```bash
npm run dev            # Vite dev server
npm run build          # Production SPA build → dist/
npm run preview        # Preview the production build
npm run serve          # Serve dist/ + API with node --env-file=.runtime.env server.mjs
npm run typecheck      # TypeScript check (src/)
npm test               # Vitest unit/browser tests
npm run test:coverage  # Vitest with coverage
npm run test:e2e       # Playwright e2e suite (boots its own Express server + temp DB)
npm run test:admin     # E2E including admin specs (seeds admin from ~/.credentials)
npm run verify         # Full gate: typecheck + coverage + e2e + merged coverage check
npm run verify:fast    # Faster gate: typecheck + coverage diff
```

## Project layout

- `src/` — React app: public pages/components, admin SPA under `src/admin/`, styles, utilities.
- `server.mjs`, `server/` — Express server, API routes, SQLite migrations, auth, media pipeline, FuPa and Instagram proxies.
- `scripts/` — E2E wrapper, coverage tooling, local demo seed and legacy backfill scripts.
- `e2e/` — Playwright specs.
- `tests/unit/` — Server-side Vitest tests.
- `specs/` — User-facing behaviour specs (`specs/planned/` for unimplemented features).
- `docs/adr/` — Architecture decision records.
- `infrastructure/` — Terraform for the EC2 host, backups, and Instagram token refresh Lambda; see `infrastructure/RUNBOOK.md`.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: typecheck and tests must pass, then GitHub Actions deploys to the EC2 instance via SSM (`/opt/clubsoft`, `docker compose up -d --build`). Production runs with Docker Compose behind Traefik with Let's Encrypt; runtime secrets live in `.runtime.env` on the host.

The separate `Coverage` workflow runs the full `npm run verify` on pushes and pull requests and publishes coverage summaries as artifacts.

See `AGENTS.md` for design reasoning and detailed technical conventions, and `docs/adr/` for architectural decisions.
