# Instagram feed (Socials section)

## The section is live, not static

On the **News** tab, below the news grid, sits **INSTAGRAM** — the club's recent Instagram posts, fetched at runtime. Instagram is the channel the club updates all the time, so this is the freshest editorial content on the site without anyone touching the website.

## When posts arrive

Up to six recent posts render as a responsive grid: one column on phones, two on tablets, three on wider screens. Each card shows:

- The image or video at 16:9. Carousel albums keep a small swipeable inner strip (no automatic slide timer).
- The post date (`22.03.2026`) and a small Instagram glyph.
- The caption, line-clamped to three lines.

The whole card links to the original post on Instagram.

## When the feed is empty or fails

If Instagram returns nothing or the request fails — for example because the access token has lapsed — the section shows one static card: **"Folge uns auf Instagram"** with a short line about what the club posts there, the account handle, and a link to the Instagram profile. No skeletons stay pulsing forever, and the page never looks broken.

### Example: the expired token

The club's Instagram access has lapsed. A visitor scrolling the homepage sees fixtures, the table, then a single clean Instagram card that still sends them to the account — followed by the rest of the page.

## What the socials section does not do

- No per-post comment or like counts displayed.
- No filter by media type.
- No posting or commenting back to Instagram.
- No auto-rotating carousel, no automatic inner-gallery timer, no sponsor insertion.
- No on-site caching of the feed; every visit produces a fresh fetch.
