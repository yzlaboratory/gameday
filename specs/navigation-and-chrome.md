# Navigation and site chrome

## A small set of routes

The public site exposes these routes:

- `/` — the homepage (fixtures, table, partners, training, Vorstand, footer).
- `/spiele` — the full fixture list grouped by month.
- `/training` — the weekly training times.
- `/news` — the News tab with the news grid and the Instagram section.
- `/Impressum` — the legal disclosure page.
- `/Datenschutzerklaerung` — the privacy policy.
- `/news/:slug` — a single news article.

Transitions feel instant: clicking a link or a news card does not produce a full page reload, and the browser's back button works. Refreshing a deep URL lands on the right page.

## The persistent header

A header renders at the top of every route. It does not scroll away with the content below.

- The club crest on the left, linking to the homepage, beside the wordmark **SVALEMANNIA / THALEXWEILER**.
- The section navigation **Start**, **Spiele**, **Training**, **News**. On phones this sits as a second row below the wordmark and stays reachable; on wider screens it sits beside the wordmark.
- An Instagram glyph on the right that links out to the club's account.

The header does not show a login button. Admin access is a tool for a handful of board members, not a public call to action, so **Anmeldung** lives at the bottom of the footer navigation next to Impressum and Datenschutzerklärung.

## The footer as nav-of-last-resort

The Footer carries the sponsor wall, the club's postal address, and the navigation list: Startseite, Spiele, Training, News, Instagram, Impressum, Datenschutzerklärung, Anmeldung. It is the reliable way back to the homepage from an article and the only link to the admin login.

## Responsive behavior

The site rearranges itself across phone, tablet and desktop widths: grids change column count, the standings table drops its less important columns on phones, the training week stacks vertically on phones, and spacing opens up on larger screens. No public section relies on horizontal scrolling.

## Language

The site is German-only today because the audience is German. That is a current-state observation, not a permanent policy.

## What the site chrome does not include

- No breadcrumb trail.
- No skip-to-content link.
- No language switcher.
- No theme switcher — the site is dark-mode-only.
- No cookie banner.
- No live chat widget.
- No disabled placeholder affordances.

## Aggregate tab-view counting

Each open of Start, Spiele, Training, News or an article sends one anonymous first-party beacon to the server, which increments a daily aggregate counter for that bucket. No cookies, IP addresses, device identifiers or profiles are stored; the admin dashboard shows the 7-day totals per tab. Impressum, Datenschutz and admin routes are not counted.
