# AGENTS.md — svthalexweiler.de

This file combines the club's design reasoning with the technical guide for working in this repository. Read the design reasoning before changing the homepage structure, adding sections, or proposing editorial content. The technical sections below cover conventions, architecture, testing, and deployment.

## Design reasoning

### Who maintains this site

The website is maintained rarely and by volunteers, not by a professional editor or an online-editorial role. There is no one whose job is to publish fresh content every day or every week.

Instagram is the channel that is updated all the time. The website is not. The site therefore has to stay useful and look intentional while its hand-written content is stale, and it must not depend on someone feeding it regularly.

### What the homepage is for

The homepage is a low-maintenance overview of the important, at-a-glance information:

- what is happening / when the next matches are (auto-updated from fupa),
- where the club sits in the table (auto-updated from fupa),
- the latest four Instagram posts alongside the latest news card (auto-updated from Instagram and the news list),
- training times, sponsors and the board directory (entered in the admin when they change).

The full news list lives on its own **News** tab (`/news`); the homepage combines the latest four Instagram posts with the latest news card directly under the table, and the News tab uses separate rows — four Instagram posts on top and all news articles below in the same compact card format. The homepage stays a compact overview and editorial content does not need to look fresh on the first screen.

Because the site is updated rarely, the homepage works with **small texts and links**: short teasers, dates, contact lines, and overviews. The bigger texts live behind paths and links — a news card on the homepage links to the full article at `/news/:slug`.

### Consequences for design decisions

- **No editorial hero.** There is no one to write or refresh a hero campaign, and nothing belongs there that is not already handled better by the automated sources (fixtures, table, Instagram) or by the small section overviews. Content on the homepage must come from an automatic source or static/rarely-entered data.
- **No content the club has to keep fresh.** Do not add featured posts, hand-picked highlights, rotating campaigns, or "latest" spotlights that need manual maintenance. If a module has no data (empty fixtures, empty table, empty Instagram feed, empty training), it must degrade gracefully with a calm message or a static link, not broken placeholders.
- **Instagram is the fresh editorial channel.** The Instagram section on the homepage (in the shared row with the latest news card under the table) and at the top of the News tab surfaces the feed automatically when the token works; if it is empty it says so with a single link to Instagram instead of pretending to load.
- **News stays small on the homepage.** News cards keep tag, date, title, and a short excerpt linking to the detail page. No full articles on the homepage.
- **Prefers static, self-maintaining layouts.** Responsive grids and wrap layouts over carousels, auto-rotation, and timers — fewer moving parts to break and nothing to maintain. **Deliberate exception:** the homepage Partner & Förderer and Vorstand sections are one-row snap rails (the partner rail advances gently every 6 s with pause on hover/focus/touch, off-screen/background pause, a visible pause button, reduced-motion opt-out and a 20 s idle pause after manual interaction; Vorstand never auto-advances); both offer "Alle anzeigen" to expand into the full grid.
- **Data that updates itself is what leads the page.** Fixtures, table, and Instagram can be allowed above slower-moving news and board content.

### Data sources and freshness

| Module | Source | Update cadence |
| --- | --- | --- |
| Nächste Spiele, Tabelle | fupa (proxied by the server) | automatic |
| Socials / Instagram | Instagram Graph API | automatic when token valid |
| Training | admin-entered slots | rare |
| News | admin-entered articles | rare |
| Vorstand | admin-entered board | rare |
| Sponsors | admin-managed logos | rare (public order rerolls server-side every 10 min) |

### When changing the homepage

Ask first: does this need a person to keep it fresh? If yes, it does not belong on the homepage unless it is fed automatically. Prefer fewer interactive widgets, graceful empty states, and small linked teasers over long inline content.

## Technical guide

### Project overview

Website for SV Alemannia Thalexweiler (German sports club) — a Vite + React 19 single-page application served in production by an Express 5 app that also exposes the JSON API, stores content in SQLite, and proxies Instagram and FuPa. Styled with Tailwind CSS v4. Deployed via Docker behind Traefik v3.3 on a single EC2 instance. The site is in German.

### Implementation conventions

- Run `npm run verify` and confirm a green exit before declaring any code-touching task complete. The script is the single canonical gate; do not declare done if it has not run, and do not bypass with `--no-verify`.
- A Husky `pre-push` hook also runs `verify:fast` (typecheck + Vitest with coverage) and gates pushes against `.git/last-good-coverage.json`. The first push from a fresh clone is informational only and seeds the cache. To reset the cache: `rm "$(git rev-parse --git-dir)/last-good-coverage.json"`.
- The regression threshold lives in `package.json` at `coverage.threshold` (default `0`, meaning any per-file `lines.pct` drop fails). Tune there rather than editing scripts.
- The pre-commit hook runs `shh check --staged`: TS/JS code must contain zero comments.
- **Test placement is mechanical (ADR 0014):** if a test file imports React (directly or via `@testing-library/react`), it belongs in the **`browser`** Vitest project — colocate it next to the source under `frontend/src/**/*.test.tsx`. Otherwise it belongs in the **`node`** project: pure frontend logic goes under `frontend/tests/**/*.test.ts`, backend tests under `backend/tests/unit/**/*.test.ts`, and tooling tests under `scripts/tests/**/*.test.ts`. No jsdom anywhere; the `browser` project runs in real Chromium via the Playwright provider, headless.
- Node 22 or newer (`engines.node` in `package.json`). `npm run typecheck` covers `frontend/`, `backend/` (`backend/server.ts`, `backend/server/**/*.ts`), unit tests, and Playwright e2e. Scripts that run TypeScript directly use `tsx`.

### Commands

```bash
npm run dev            # Vite dev server (port 4321, proxies /api and /media to 4322)
npm run build          # Production build: SPA → ./dist, server → ./dist-server
npm run build:server   # Compile typed server to ./dist-server
npm run dev:api        # Run the TypeScript API server with tsx
npm run preview        # Preview the built SPA (port 4321)
npm run serve          # Run backend/server.ts with .env via tsx
npm run typecheck      # tsc --noEmit (frontend, backend, scripts/tests, configs)
npm test               # Run Vitest unit tests once
npm run test:watch     # Vitest watch mode
npm run test:coverage  # Run Vitest with V8 coverage (writes coverage/coverage-summary.json)
npm run verify         # Canonical end-of-task gate: typecheck + coverage + e2e + merged coverage gate
npm run verify:fast    # Fast tier: typecheck + Vitest coverage + coverage diff
npm run test:e2e       # Run Playwright e2e suite via the e2e server lifecycle wrapper
npm run test:admin     # As test:e2e, but also seeds an admin user from ~/.credentials
```

### Local e2e

The Playwright suite under `frontend/e2e/` runs against the real Express server, booted by `scripts/run-e2e.mjs`. The wrapper provisions a fresh per-run SQLite DB and media root under `/tmp/gameday-e2e/` (override with `E2E_DATA_DIR`), seeds public demo data with `tsx`, starts the typed server through `tsx`, rebuilds the SPA with sourcemaps unless `E2E_SKIP_BUILD=1`, traps `SIGTERM` so V8 flushes the server-side coverage dump, and forwards extra CLI args to `playwright test`.

```bash
# Public-only run — no admin login needed.
npm run test:e2e

# Admin-login run — sources ~/.credentials and forwards
# GAMEDAY_ADMIN_EMAIL / GAMEDAY_ADMIN_PASSWORD as
# PLAYWRIGHT_ADMIN_EMAIL / PLAYWRIGHT_ADMIN_PASSWORD so the wrapper can
# seed an admin user before Playwright starts. Admin specs skip cleanly
# when those vars are missing, so CI without secrets stays green.
npm run test:admin

# Run a single spec / pass extra Playwright flags through the wrapper:
npm run test:e2e -- frontend/e2e/homepage.spec.ts --headed
```

Playwright browser coverage is recorded by `frontend/e2e/support/fixtures.ts` and merged with Vitest and server-side coverage by `scripts/merge-coverage.mjs`. The wrapper is the single canonical entry point for both local `npm run verify` and CI — no second copy of the boot recipe.

### Architecture

Product code is split into `frontend/` (Vite + React SPA, browser e2e, pure-logic tests) and `backend/` (typed Express server and backend tests); shared tooling, configs, docs, and infrastructure stay at the repository root.

**Vite + React 19 SPA** with client-side routing via `react-router-dom` v7. Production is served by Express (`backend/server.ts`) which serves the static build with compression and immutable caching for hashed assets, injects route-aware title/description/Open Graph tags into `index.html` (`backend/server/site-meta.ts`), serves `/sitemap.xml` and uploaded media, and exposes the API. There is no SSR.

Public routes are eager-loaded; every `/admin/*` route, plus `AdminLayout`, is lazy-loaded behind `Suspense` in `frontend/src/App.tsx` so admin code does not ship in the main bundle.

#### Key directories

- `frontend/src/main.tsx` — React entry point; wraps `<App />` in `<BrowserRouter>` and mounts the dev-only Agentation toolbar.
- `frontend/src/App.tsx` — Route table. Public: `/`, `/news`, `/news/:path`, `/training`, `/spiele`, `/Impressum`, `/Datenschutzerklaerung` under `<Layout>`. Admin: `/admin/login`, `/admin/reset`, then lazy-loaded protected routes under `RequireAuth` + `AdminLayout`.
- `frontend/src/components/` — Public React components (`.tsx`). `Layout.tsx` renders `<Header />` + `<Outlet />`; each page renders its own `<Footer />`. `Skeleton.tsx` is the plain-div loading placeholder used on public sections.
- `frontend/src/pages/` — Public route components: `HomePage`, `NewsPage`, `NewsDetailPage`, `SchedulePage`, `TrainingPage`, `ImpressumPage`, `DatenschutzPage`.
- `frontend/src/admin/` — Admin SPA: auth context, API client with CSRF token, layout/shell, UI primitives, and pages (dashboard, news, media, sponsors, Vorstand, training, admins, public preview).
- `frontend/src/utilities/publicData.ts` — Typed public data fetchers (`/api/news/public`, `/api/sponsors/public`, `/api/vorstand/public`). `fetchJson` keeps a module-level in-flight/promise cache keyed by URL so components such as `PartnersSection` and `Footer` share one sponsors request. Sponsor order from the API is preserved as-is.
- `frontend/src/styles/` — Tailwind v4 entry (`global.css`), public theme (`public.css`), admin theme (`admin.css`), and self-hosted fonts (`fonts.css`).
- `frontend/src/assets/` — Images and fonts imported by the app or used by the local seed/backfill scripts.
- `backend/server.ts` — Typed Express 5 server: static build, meta injection, sitemap, `/media`, API routers, FuPa proxy, Instagram endpoint. Compiled by `tsconfig.server.json` to `dist-server/` for production; `npm run build:server` also copies `backend/server/schema/` SQL files next to the compiled `db.js`.
- `backend/server/fupa.ts` — FuPa fixtures/standings handler proxied by `/api/fupa/*`.
- `backend/server/routes/` — Typed JSON API routers for `auth`, `analytics`, `media`, `news`, `sponsors`, `vorstand`, `training`.
- `backend/server/schema/` — Numbered SQLite migrations, applied in order by `backend/server/db.ts`.
- `backend/server/sponsor-order.ts` — Weighted public sponsor ordering (Efraimidis–Spirakis exponential key, deterministic per 10-minute bucket).
- `backend/server/auth.ts`, `backend/server/middleware.ts` — Argon2 admin auth, cookie sessions, CSRF, Helmet/security headers, Express request typing for `session`/`admin`.
- `backend/server/types.ts` — Shared row/domain types (`Db`, `AdminRow`, `NewsRow`, `SponsorRow`, `VorstandRow`, `TrainingSlotRow`, etc.).
- `frontend/e2e/` — Playwright specs and `support/fixtures.ts` (coverage capture).
- `frontend/tests/` — Node-project Vitest tests for pure frontend logic and admin helpers; `frontend/tests/setup-dom.ts` is the browser-project setup.
- `backend/tests/unit/` — Node-project Vitest tests for server modules and routes.
- `scripts/` — E2E lifecycle wrapper, coverage merge/verify/baseline tools, `seed-local-demo.mjs` (demo DB + media, run via `tsx`), `backfill.mjs` (legacy asset import, run via `tsx`), `copy-server-assets.mjs`, and their tests in `scripts/tests/`.

#### Content and data flow

- All editable content (news, sponsors, Vorstand, training) lives in SQLite (`DB_PATH`, default `/var/lib/gameday/app.db`); uploaded/sanitized media lives under `MEDIA_ROOT` (default `/var/lib/gameday/media`) and is served at `/media/*`.
- Admin API mutations require a session cookie plus CSRF token. Public read endpoints are `/api/news/public`, `/api/news/public/:slug`, `/api/sponsors/public`, `/api/vorstand/public`, `/api/training/public`, `/api/fupa/fixtures`, `/api/fupa/standings`, `/api/instagram`.
- Page views per tab are recorded first-party via `POST /api/analytics/view`; admins read counts via `GET /api/analytics/tabs`.
- News bodies are structured editor blocks (`frontend/src/admin/pages/news-editor/`) compiled and sanitized into HTML by `backend/server/news-blocks.ts` and `backend/server/sanitize.ts`; sponsor logos and Vorstand portraits go through the `sharp`/`svgo` media pipeline in `backend/server/routes/media.ts`.

#### External integrations

- **Instagram Graph API v22.0**: `GET /api/instagram` fetches the club feed (`17841429201354204`) from `https://graph.facebook.com/v22.0` using a Meta Business system user token from `backend/server/instagram-token.ts` (`IG_ACCESS_TOKEN`, populated in production by the SSM preload and locally via `.env`; the feed loader still caches responses for 5 minutes and retries once on an auth error). Media URLs are rewritten to `GET /api/instagram/media?url=…`, a host-restricted proxy that serves Meta CDN images/videos through the backend so browsers never connect to Meta directly. On missing/placeholder token or any error the feed returns `[]`; the frontend shows a calm fallback link instead of failing.
- **FuPa**: `/api/fupa/fixtures` and `/api/fupa/standings` proxy FuPa through `backend/server/fupa.ts`; failures return an empty snapshot so sections degrade gracefully.
- **AWS infrastructure** (`infrastructure/`): Terraform stack for the single EC2 app host, EBS data volume, S3 SQLite backups, DLM snapshots, and the Secrets Manager secret holding the Instagram system user token. There is no automatic token refresh; the token is regenerated by hand in Meta Business Settings if it is ever invalidated. See `infrastructure/RUNBOOK.md`.

#### Styling

- Tailwind CSS v4 via `@tailwindcss/vite`. No component library (MUI/Emotion were removed); use the local primitives in `frontend/src/admin/ui/` and plain elements on the public site.
- Public site uses the CSS variables and `.cs-*` classes in `frontend/src/styles/public.css`; admin uses `frontend/src/styles/admin.css`.
- Fonts are self-hosted (`frontend/src/assets/fonts`, `frontend/src/styles/fonts.css`); icons are inline SVG components in `frontend/src/components/icons.tsx`.

### Local visual feedback (Agentation)

- **Agentation** is installed as a dev dependency and mounted in `frontend/src/main.tsx` behind `import.meta.env.DEV`, with `endpoint="http://localhost:4747"` and `appName="gameday"`. It is strictly a local development tool: production builds tree-shake it out and it must never be shipped to the public site.
- Use it against the local stack: start the API (`PORT=4322 DB_PATH=… MEDIA_ROOT=… npm run dev:api`, which loads `.env` when present, or `npm run serve`) and Vite (`npm run dev`), open `http://localhost:4321` (or `/admin`), and click the bottom-right Agentation icon to annotate elements. Annotations include CSS selectors, React component names, computed styles, and source paths. Use local demo content (`npm run seed:demo` with the same `DB_PATH`/`MEDIA_ROOT`) and never point the dev stack at production content.
- **MCP integration:** the local server runs via `npx -y agentation-mcp server` (HTTP + stdio on port `4747`, storage in `~/.agentation/store.db`). It is registered globally in `~/.config/opencode/opencode.jsonc` under `mcp.servers.agentation` for OpenCode; `npx -y agentation-mcp doctor` checks Node and server health, and the toolbar shows **MCP Connected** when the browser endpoint is reachable.
- Agents can read and answer annotations with the `agentation_*` MCP tools (`agentation_get_all_pending`, `agentation_list_sessions`, `agentation_get_session`, `agentation_acknowledge`, `agentation_reply`, `agentation_resolve`, `agentation_dismiss`, `agentation_watch_annotations`). Verify a setup end-to-end by adding a note in the browser, calling `agentation_get_all_pending`, then dismissing or resolving the test note.
- Desktop browser only (not mobile-optimized); free for internal use under PolyForm Shield. If MCP is not configured, the toolbar still works in manual copy/paste mode.

### Testing and coverage

- `vitest.config.ts` defines two projects: `node` (`backend/tests`, `frontend/tests`, `scripts/tests`) and `browser` (React component tests colocated in `frontend/src`, real Chromium).
- `npm run verify` runs typecheck (including server and tests), Vitest with coverage, Playwright e2e (rebuilding `dist` with sourcemaps and running the server through `tsx`), merges browser + node + server coverage with `scripts/merge-coverage.mjs`, and gates per-file coverage via `scripts/verify-coverage.mjs --tier=full`.
- Per-file coverage baselines are cached in `.git/last-good-coverage*.json` (local) and enforced by the pre-push hook via `verify:fast`; CI's `Coverage` workflow runs `npm run verify` (coverage collection, artifacts) and relies on the SonarQube quality gate for new-code coverage.

### Deployment

- Push to `main` triggers `.github/workflows/coverage.yml`: `coverage` runs `npm run verify`, then `sonar` runs the SonarQube Cloud scan with `sonar.qualitygate.wait=true` (and fails on `main` if `SONAR_TOKEN` is missing). After `Coverage` succeeds, `.github/workflows/docker.yml` pushes the image to GHCR and `.github/workflows/deploy.yml` calls the reusable yz-infra deploy workflow to roll the pinned image on yz-vps under `/srv/apps/gameday`.
- `Dockerfile` builds the SPA (`dist/`) and typed server (`dist-server/`) in the builder stage and runs `node --import ./dist-server/preload.js dist-server/server.js` on port 4321 inside the container.
- `compose.yaml` runs the app behind the shared yz-infra Traefik with Let's Encrypt SSL; data lives in `./data` (SQLite) and media in a Cloudflare R2 bucket.
- Domains: `svthalexweiler.de` / `www.svthalexweiler.de`.
- Production reads SSM parameters under `/yz/gameday/prod/` via `backend/preload.ts` (the container mounts `/etc/yz-infra/aws/gameday.credentials` and sets `SSM_PREFIX`): `IG_ACCESS_TOKEN`, `YZ_AUTH_ISSUER` (`https://auth.yzlaboratory.dev/t/gameday`), the gameday-scoped `YZ_AUTH_INTERNAL_TOKEN` (HMAC-derived tenant token), `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`. `.env` keeps only `APP_DOMAIN` / `SSM_PREFIX` production bootstrap values and local-dev fallbacks.
- Admin authentication uses yz-auth's internal account API through gameday's own login form: `/api/auth/login` calls `POST /internal/t/gameday/authenticate`, and `/api/auth/admins` calls the invite and disable endpoints. Only emails present in the local `admins` table can log in (new admins are inserted when invited; deleting an admin also clears their sessions and disables the yz-auth account). Production fails closed at startup if the yz-auth settings are missing, and the legacy local password-reset endpoints are disabled in yz-auth mode.

### Environment variables

- `IG_ACCESS_TOKEN` — Instagram system user access token. In production it is loaded from SSM Parameter Store by `backend/preload.ts`; locally it comes from `.env`. If missing or equal to `"placeholder"`, `/api/instagram` returns `[]`.
- `YZ_AUTH_ISSUER` / `YZ_AUTH_INTERNAL_TOKEN` — yz-auth tenant issuer URL and tenant-scoped internal API token; required in production.
- `R2_ENDPOINT` / `R2_BUCKET` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_MEDIA_PREFIX` — Cloudflare R2 media storage; local filesystem is used when unset.
- `PORT` — server port (default 4321).
- `DB_PATH` — SQLite file path (default `/var/lib/gameday/app.db`).
- `MEDIA_ROOT` — uploaded media directory (default `/var/lib/gameday/media`).
- `FUPA_TEAM_SLUG` / `FUPA_CLUB_SLUG` — FuPa team/club identifiers (defaults `sv-thalexweiler-m1` / `sv-thalexweiler`).
- `NODE_ENV` — set to `production` to mark session cookies `Secure`.

### Working notes and decisions

- Architectural decisions live in `docs/adr/` (start with the relevant numbered ADR before changing auth, data models, coverage, or deployment).
