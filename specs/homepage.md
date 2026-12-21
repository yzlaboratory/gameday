# Homepage

## The visitor arrives at svthalexweiler.de

A villager in Thalexweiler hears at the bakery that the next home match is coming up. They pull out their phone and open `svthalexweiler.de` in Chrome.

The page opens with a dark header band: the club crest sits beside the stacked wordmark **SVALEMANNIA / THALEXWEILER**, and an Instagram glyph on the right links out to the club's account.

Below the header the visitor scrolls through fixed sections, **live data first and slowly-changing content last**:

1. **NÄCHSTE SPIELE** — the next fixtures from the league data. The first upcoming match is marked **Nächstes Spiel**; each card shows weekday and full date, kickoff time, both teams, `Heim`/`Auswärts`, and the competition. A link leads to `/spiele`.
2. **TABELLE** — the current league table, with the club's own row highlighted and a "zuletzt aktualisiert" note. On phones the table keeps only `#`, Team, Sp, Diff. and P visible; wider screens show S, U, N and Tore too.
3. **PARTNER & FÖRDERER** — every active sponsor as a card in a responsive grid (two columns on phones, three on small tablets, four on desktop), with a large logo panel, the sponsor's name, optional tagline, and a link to their website. Fixed order from the admin; the section is hidden when no sponsors are available.
4. **INSTAGRAM** — the club's latest Instagram posts as a small grid, or a single "Folge uns auf Instagram" card when the feed is empty or unreachable.
5. **TRAINING** — the weekly training times entered in the admin. On wide screens as a seven-day column grid, on phones as a stacked list of days that have times. When no times are entered a single note says the times are being updated.
6. **ALEMANNIA NEWS** — the most recent news items as short teaser cards, newest first, each linking to the full article.
7. **VORSTAND** — the board of directors as a contact card grid.
8. **Footer** — a larger partner logo wall, club address, navigation, and the copyright line.

The site is maintained rarely and should look intentional while content is stale. See `AGENTS.md` for the reasoning, and the other specs for each section.

### Example: the match-goer

A visitor on a phone opens the homepage during the winter break. The first card says **Nächstes Spiel** for the first Sunday in February, shows both crests and "Auswärts" in blue, with the league table just below it. No article has been written for weeks — the page still shows what matters first.

### Example: the first-time supporter

A relative visiting from out of town opens the site on a laptop to find a contact for joining. They scroll past fixtures, table, Instagram and training to VORSTAND, where every board member's email and phone number is always visible.

## Section ordering is fixed

The order above is canonical: auto-updating information first (`Nächste Spiele`, `Tabelle`, `Instagram`), the partner section in front of Instagram, then the rarely-entered `Training`, `Alemannia News` and `Vorstand`, then the Footer. New sections must not claim homepage space unless they are fed automatically or are one of the listed modules.

## What the homepage does not do

- No editorial hero or campaign banner — there is nobody to keep one fresh.
- No login, cart or search chrome.
- No newsletter signup.
- No contact form — contact is always a `mailto:`, `tel:`, or Instagram DM.
- No full articles inline — teasers link to `/news/:slug`.
- No carousels, auto-rotation or sponsor ads inside editorial rows.
