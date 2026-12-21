# Sponsor display

Sponsors underwrite the club's facilities, youth teams and festivities, so every partner is shown in a readable, uniform way without needing anyone to maintain a rotation.

## Where sponsors appear

1. **Homepage — PARTNER & FÖRDERER** (after TABELLE, before TRAINING): every active sponsor as a card in a one-row snap rail — two cards visible on phones, three on small tablets, four on desktop. Each card has a compact 3:2 light logo panel, the sponsor's name, its optional tagline, and links to the sponsor's website. The rail auto-advances one page every 6 s while visible; it pauses on hover/focus/touch, when off-screen or in a background tab, has a visible pause/play button, respects `prefers-reduced-motion` (manual only) and pauses for 20 s after any manual interaction. "Alle anzeigen" expands the full grid. The section is hidden entirely when no sponsors exist.
2. **Footer** — a logo wall on every page: two columns on small phones, three on phones, four/five/seven on wider screens, each logo on a compact 3:2 light tile with the sponsor's name as link/tooltip text.

There are no ad cards inside the news or Instagram rows and no other rotating panels. Editorial rows stay uninterrupted; the single partner rail needs no manual upkeep.

## Order and visibility

Both surfaces use the same weighted-random order, computed in the backend: each sponsor draws a random key biased by its contribution weight (Efraimidis-Spirakis), so higher-weight sponsors tend to appear earlier while lower-weight sponsors can still outrank them. The draw is seeded by a 10-minute time bucket, so the order is identical for every visitor and every page load within the window and rerolls automatically every 10 minutes; there is no per-user or per-request shuffling.

Each logo preserves its original colours and proportions (contained, not cropped, not desaturated, not inverted) on a light tile. Every card and tile links to the sponsor's website and carries the sponsor's name for assistive technology.

Sponsors whose logo asset is the club's own crest (a fallback for partners without a usable logo file) are filtered out — they would render as the club's own mark among third-party brands.

### Example: a visitor on a phone

Scrolling past the league table, the visitor sees the partner cards in two columns with legible logos, names and what each business does; further down, the footer wall repeats the logos at a comfortable size.

## Inactive or former sponsors

Inactive partnerships never reach the visitor. When a sponsor returns, they reappear in their ordered place.

## What sponsor display does not do

- No sponsor detail pages — only the logo, name/tagline and outbound link.
- No tier labels shown to visitors. Contribution weight only influences ordering.
- No ad-server integration; no rotation, no timers.
- No impressions or click reporting.
