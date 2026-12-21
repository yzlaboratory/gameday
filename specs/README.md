# Specs

Prose-style user scenarios for the SV Alemannia Thalexweiler website.

Each file describes what a person using the site experiences. Implementation details (component structure, routing config, build tooling, data shapes, endpoint definitions) live in the code, in `AGENTS.md`, and in `docs/adr/` — not in these specs. If a paragraph here only makes sense by reading source, it has drifted and should be moved.

"Person using the site" covers both public visitors and admins. Both get scenarios written the same way.

## Current behavior

- `homepage.md` — Landing page flow: fixtures, table, partners, training, board members, footer sponsors.
- `news-browsing.md` — The News tab at `/news`, the news teaser grid, and reading a single article.
- `instagram-feed.md` — The Instagram grid and its follow-card fallback, fetched live.
- `vorstand.md` — Viewing the board of directors and their contact details.
- `sponsor-display.md` — Sponsor wall in the footer: fixed order, uniform tiles.
- `legal-pages.md` — Impressum and Datenschutzerklärung static pages.
- `navigation-and-chrome.md` — Header, footer, and site-wide navigation.

### Shipped features (originally written as planned specs)

- `shipped/league-standings.md` — Tabelle on the homepage.
- `shipped/game-schedule.md` — Next-fixtures section and `/spiele` route.
- `shipped/training-times.md` — Weekly training grid and `/training` route.
- `shipped/admin-auth.md` — Admin login for a small set of trusted board members.
- `shipped/admin-news-editor.md` — Browser-based news CRUD.
- `shipped/admin-sponsor-editor.md` — Sponsor CRUD with weight and status.
- `shipped/admin-vorstand-editor.md` — Vorstand CRUD with reordering.
- `shipped/mobile-sponsor-visibility.md` — Superseded: sponsor rotators removed in favour of the footer wall.

## Planned (not yet implemented)

See `planned/README.md` for the shared shape every planned spec follows. Files:

- `planned/contact-form.md` — `/kontakt` catch-all form, server-routed by topic.
- `planned/cart.md` — Placeholder for the header cart affordance's roadmap (merch and/or membership dues).

## Where architecture lives

- `docs/adr/0000-template.md` — template for new ADRs.
- `docs/adr/0001-migrate-hardcoded-data-to-database.md` — the umbrella decision the admin specs depend on.
- `docs/adr/0002-aws-as-infrastructure.md` — hosting baseline.
- `docs/adr/0003-architecture-backlog.md` — open architectural questions per planned feature, kept here until each feature is scheduled and graduates into its own ADR.
- `docs/adr/0004-database-postgres-on-rds.md` — **superseded by 0007**.
- `docs/adr/0005-compute-ecs-fargate-behind-alb.md` — **superseded by 0008**.
- `docs/adr/0006-api-shape-rest-json.md` — internal API shape.
- `docs/adr/0007-database-sqlite-on-ebs.md` — datastore (SQLite file on the app host's EBS volume, weekly `.backup` to S3).
- `docs/adr/0008-compute-single-ec2-with-traefik.md` — compute topology (single EC2, Traefik, Let's Encrypt).
- `docs/adr/0009-admin-authentication-mechanics.md` — hashing, sessions, timeouts, security headers.
- `docs/adr/0010-news-editor-data-model.md` — TipTap, HTML sanitization, image pipeline.
- `docs/adr/0011-sponsor-data-model.md` — sponsor schema, palette, SVG sanitization.
- `docs/adr/0012-vorstand-data-model.md` — Vorstand schema, reorder model, portrait pipeline.
- `docs/adr/0013-theme-editor-data-model.md` — theme editor data model.
- `docs/adr/0014-test-runtime-and-coverage-tooling.md` — test placement and coverage tooling.
- `docs/adr/0015-local-coverage-gates-for-agent-loops.md` — local coverage gates.
- `docs/adr/0016-first-party-tab-view-counter.md` — first-party tab view counter.

## Conventions

- One scenario per file. Each file readable cold, without the others.
- Vignettes use generic personas (a parent, a villager, a sponsor). Real names, phone numbers, and email addresses do not belong in scenarios — they rot fast and they are PII.
- Tables of board members, sponsor lists, news titles, and other live data are *not* duplicated in specs. The code is the source of truth for content; specs describe shape and behavior.
