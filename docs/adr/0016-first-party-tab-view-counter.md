# ADR 0016 — First-party, cookieless tab-view counter

- **Status:** Accepted
- **Date:** 2026-12-21
- **Deciders:** Yannik Zeyer.
- **Supersedes:** none
- **Superseded by:** none
- **Related:** ADR 0009 (auth mechanics), `specs/navigation-and-chrome.md`, `AGENTS.md`.

## Context

The board wants to know how often the public tabs (Start, Spiele, Training, News) and news articles are opened, without adding a maintenance burden or a consent banner to a low-maintenance club website. The site has no cookie banner, no third-party scripts, and is hosted on a single EC2 instance with the app's SQLite database (`/var/lib/clubsoft`). The audience is German, so DSGVO/TDDDG expectations apply.

## Decision

1. **Own the counter — no third-party analytics, no cookies.** No Google Analytics, no pixels, no external script, no cookie or `localStorage` entry. That keeps the existing no-cookie-banner setup intact and avoids data-processing agreements with US providers.
2. **Aggregate only, no personal data.** The browser sends one first-party beacon per public route view to `POST /api/analytics/view` with the pathname. The server maps the path to one of five buckets (`start`, `spiele`, `training`, `news`, `artikel`), ignores everything else (Impressum, Datenschutz, admin), and increments a `(day, bucket, count)` row in SQLite. IP addresses, user agents, referrers, device identifiers and per-user history are never stored.
3. **Client route tracking in the public layout only.** `Layout` calls `useTabTracking()`, which fires a `fetch(..., { keepalive: true })` on pathname change for the five tracked routes. Admin routes are outside `Layout` and are never counted.
4. **Reading requires an admin session.** `GET /api/analytics/tabs?days=N` is guarded by `requireAuth` and returns per-bucket counts for the last N days (default 7). The admin dashboard shows the 7-day total and per-tab breakdown in the existing page-views KPI card.
5. **Abuse guard without identifiers.** The public beacon route is rate-limited per IP in memory (300/min) like the login route; the IP is used only by the in-process limiter and never persisted.
6. **Disclosed in the Datenschutzerklärung.** A short "Eigene Zugriffsstatistik" paragraph explains the cookieless, non-personal counting.

## Alternatives considered

- **Google Analytics 4 / Meta Pixel.** Rejected: third-party cookies, consent banner required, US transfer questions, overkill for counting four tabs.
- **Self-hosted Plausible / Umami / Matomo.** Viable if richer reporting (referrers, countries, funnels) is ever needed, but adds another service and database to operate on the single small EC2 box. Deferred until a concrete reporting need appears.
- **Parsing server access logs / counting Express requests only.** Zero client code, but SPA navigations never hit the server, so client-side tab switches would be invisible; also logs contain IPs and would need retention rules.
- **Unique visitors / sessions.** Rejected: requires a persistent identifier (cookie, fingerprint or IP hashing), which is personal data and triggers consent/retention questions. Aggregate view counts answer the club's question.

## Consequences

### Positive

- Zero maintenance, zero third-party scripts, no banner, tiny payload (one beacon per route change), rows are one per day and bucket.
- The Datenschutz page stays truthful: no cookies, no personal data, no profiles.
- The dashboard's existing "Seitenaufrufe / 7 T." placeholder is filled with real numbers.

### Negative / costs

- Counts views, not people; bots and reloads inflate numbers and there is no bot filtering. Acceptable for relative tab popularity.
- No referrers, time-on-page, devices or geography. Revisit with a self-hosted analytics tool only if sponsors or the board need more.
- The counter lives in the same SQLite DB, so restoring an old DB backup rolls the counts back.
