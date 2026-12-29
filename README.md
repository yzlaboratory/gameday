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
DB_PATH=/tmp/gameday-local/app.db MEDIA_ROOT=/tmp/gameday-local/media npm run seed:demo
PORT=4322 DB_PATH=/tmp/gameday-local/app.db MEDIA_ROOT=/tmp/gameday-local/media npm run dev:api
npm run dev          # in a second terminal
```

Vite proxies `/api` and `/media` to `http://localhost:4322`.

## Commands

```bash
npm run dev            # Vite dev server
npm run build          # Production build: SPA → dist/, server → dist-server/
npm run build:server   # Compile typed server to dist-server/
npm run dev:api        # Run the TypeScript API server (backend/server.ts) via tsx, loading .env if present
npm run preview        # Preview the production build
npm run serve          # Run backend/server.ts with .env via tsx
npm run seed:demo      # Seed a local demo SQLite DB + media
npm run backfill       # One-time import of legacy fixture content
npm run typecheck      # TypeScript check (frontend, backend, tests, e2e)
npm test               # Vitest unit/browser tests
npm run test:coverage  # Vitest with coverage
npm run test:e2e       # Playwright e2e suite (boots its own Express server + temp DB)
npm run test:admin     # E2E including admin specs (seeds admin from ~/.credentials)
npm run verify         # Full gate: typecheck + coverage + e2e + merged coverage check
npm run verify:fast    # Faster gate: typecheck + coverage diff
```

## Project layout

- `frontend/` — React app (`src/`, `index.html`, `public/`), Playwright browser tests (`e2e/`), and pure-logic frontend tests (`tests/`).
- `backend/` — typed Express server (`server.ts`, `server/`), SQLite migrations, auth, media pipeline, FuPa and Instagram proxies, and backend unit tests (`tests/unit/`); compiled to `dist-server/` for production.
- `scripts/` — E2E wrapper, coverage tooling, local demo seed and legacy backfill scripts, plus their tests (`scripts/tests/`).
- `docs/adr/` — Architecture decision records.
- `infrastructure/` — Terraform for the EC2 host, backups, and the Instagram token secret; see `infrastructure/RUNBOOK.md`.

## Deployment

Pushing to `main` triggers the `Coverage` workflow: its `coverage` job runs the full `npm run verify` and publishes coverage artifacts, then the `sonar` job runs the SonarQube Cloud scan with `sonar.qualitygate.wait=true`. Only when the whole `Coverage` workflow succeeds does `.github/workflows/docker.yml` build and push the container image to GHCR, and `.github/workflows/deploy.yml` calls the reusable deploy workflow in `yz-infra` over Tailscale SSH to deploy the pinned image to `/srv/apps/gameday` on the yz-vps host. The Docker build compiles the SPA and server; production runs `node --import ./dist-server/preload.js dist-server/server.js` in Docker Compose behind the shared Traefik with Let's Encrypt. The preload reads the app's SSM parameters (`/yz/gameday/prod`, including the Instagram system user token as `IG_ACCESS_TOKEN`) into the environment at startup; `.env` is a local-dev fallback excluded from Docker builds, and deploy injects no token.

The `Coverage` workflow also runs on pull requests and uploads the merged coverage HTML report for Sonar. Its SonarQube scan runs on pushes and same-repository pull requests. The merged coverage report is written to `coverage/report/lcov.info` and imported via `sonar-project.properties`. The per-file coverage regression diff is kept as the local pre-push gate (`verify:fast`); CI relies on the full test suite plus the SonarQube quality gate.

SonarQube Cloud setup for this public repository:

1. Import `yzlaboratory/gameday` into the `yzlaboratory` SonarQube Cloud organization (free plan for public repositories). The default project key is `yzlaboratory_gameday`; update `sonar.projectKey` / `sonar.organization` in `sonar-project.properties` if yours differs.
2. Disable **Automatic Analysis** in the SonarQube Cloud project settings, since CI now runs the analysis.
3. Add a `SONAR_TOKEN` repository secret (GitHub → Settings → Secrets and variables → Actions). The `sonar` job fails on pushes to `main` when the secret is missing, so deploys only run after a green SonarQube gate; pull requests from forks without secrets skip the scan.
4. The scan always waits for the SonarQube Cloud quality gate (`sonar.qualitygate.wait=true`); no repository variable override is needed.

See `AGENTS.md` for design reasoning and detailed technical conventions, and `docs/adr/` for architectural decisions.
