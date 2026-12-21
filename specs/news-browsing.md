# News browsing

## The news grid on the homepage

The news section is titled **ALEMANNIA NEWS** and shows up to six cards in a responsive grid: one column on phones, two on small tablets, three on wider screens. Every card is a short teaser, not an article: category tag, date (`22.03.2026`), title, and a three-line excerpt. Cards with a real photo use it at 16:9; cards without one show a neutral tile with a small club crest.

News is sorted newest first. Dates are always visible so old posts never pretend to be fresh; there is no "latest" spotlight. There is no carousel, no swipe rail and no sponsor card mixed into the news row.

### Example: the freshest news

On the homepage the top-left card is whatever the club announced most recently. Tapping it opens the full article.

## Reading a single article

Every news card links to `/news/:slug`. Tapping a card navigates without a full reload.

On the detail page the visitor sees:

- A back link **Zur Startseite**.
- Category tag and date, then one large title.
- A 16:9 hero image only when the article has a real photo. A missing photo or the placeholder crest is not rendered as a giant hero.
- The article text in a readable single column: roughly 65–70 characters per line, clear paragraph spacing, styled headings, lists, quotes, callouts and links.

The footer appears beneath.

### Example: the deep-read

A visitor taps the call-for-volunteers card from the homepage. The short preview opens into the full article — a candid explanation that the club needs help, with named contacts — laid out as comfortable prose instead of a wall of text.

## Missing-article fallback

If the visitor types a slug that doesn't exist, the page shows **"Artikel nicht gefunden"** with a link back to the start page. Header and footer still render.

## What news browsing does not include

- No separate news index page — the homepage grid is the overview.
- No pagination or "load more".
- No filtering by tag. The tag is decorative, not a facet.
- No search, comments, likes or shares.
- No RSS.
