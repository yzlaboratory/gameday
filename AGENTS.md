# AGENTS.md — design reasoning for svthalexweiler.de

This file records the club's own reasoning for why the public site is shaped the way it is. Read it before changing the homepage structure, adding sections, or proposing editorial content. Technical conventions live in `CLAUDE.md`.

## Who maintains this site

The website is maintained rarely and by volunteers, not by a professional editor or an online-editorial role. There is no one whose job is to publish fresh content every day or every week.

Instagram is the channel that is updated all the time. The website is not. The site therefore has to stay useful and look intentional while its hand-written content is stale, and it must not depend on someone feeding it regularly.

## What the homepage is for

The homepage is a low-maintenance overview of the important, at-a-glance information:

- what is happening / when the next matches are (auto-updated from fupa),
- where the club sits in the table (auto-updated from fupa),
- training times, sponsors and the board directory (entered in the admin when they change).

News and the Instagram feed live on their own **News** tab (`/news`), so the homepage stays a compact overview and editorial content does not need to look fresh on the first screen.

Because the site is updated rarely, the homepage works with **small texts and links**: short teasers, dates, contact lines, and overviews. The bigger texts live behind paths and links — a news card on the homepage links to the full article at `/news/:slug`.

## Consequences for design decisions

- **No editorial hero.** There is no one to write or refresh a hero campaign, and nothing belongs there that is not already handled better by the automated sources (fixtures, table, Instagram) or by the small section overviews. Content on the homepage must come from an automatic source or static/rarely-entered data.
- **No content the club has to keep fresh.** Do not add featured posts, hand-picked highlights, rotating campaigns, or "latest" spotlights that need manual maintenance. If a module has no data (empty fixtures, empty table, empty Instagram feed, empty training), it must degrade gracefully with a calm message or a static link, not skeletons or broken placeholders.
- **Instagram is the fresh editorial channel.** The Instagram section on the News tab surfaces the feed automatically when the token works; if it is empty it says so with a single link to Instagram instead of pretending to load.
- **News stays small on the homepage.** News cards keep tag, date, title, and a short excerpt linking to the detail page. No full articles on the homepage, no separate news index page required.
- **Prefers static, self-maintaining layouts.** Responsive grids and wrap layouts over carousels, auto-rotation, and timers — fewer moving parts to break and nothing to maintain. **Deliberate exception:** the homepage Partner & Förderer and Vorstand sections are one-row snap rails (the partner rail advances gently every 6 s with pause on hover/focus/touch, off-screen/background pause, a visible pause button, reduced-motion opt-out and a 20 s idle pause after manual interaction; Vorstand never auto-advances); both offer "Alle anzeigen" to expand into the full grid.
- **Data that updates itself is what leads the page.** Fixtures, table, and Instagram can be allowed above slower-moving news and board content.

## Data sources and freshness

| Module | Source | Update cadence |
| --- | --- | --- |
| Nächste Spiele, Tabelle | fupa API (proxied) | automatic |
| Socials / Instagram | Instagram Graph API | automatic when token valid |
| Training | admin-entered slots | rare |
| News | admin-entered articles | rare |
| Vorstand | admin-entered board | rare |
| Sponsors | admin-managed logos | rare |

## When changing the homepage

Ask first: does this need a person to keep it fresh? If yes, it does not belong on the homepage unless it is fed automatically. Prefer fewer interactive widgets, graceful empty states, and small linked teasers over long inline content.
