import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_DESCRIPTION,
  SITE_ORIGIN,
  escapeHtml,
  injectInitialData,
  injectMeta,
  resolvePageMeta,
  sitemapXml,
} from "../../server/site-meta.ts";

const template = fs.readFileSync(
  path.resolve(__dirname, "../../../frontend/index.html"),
  "utf8",
);

describe("resolvePageMeta", () => {
  it("resolves the homepage with default image and type", () => {
    const meta = resolvePageMeta({ pathname: "/" });
    expect(meta).toMatchObject({
      path: "/",
      url: `${SITE_ORIGIN}/`,
      title: "SV Alemannia Thalexweiler",
      description: DEFAULT_DESCRIPTION,
      type: "website",
      image: `${SITE_ORIGIN}/og-image.png`,
    });
  });

  it("matches static pages case-insensitively with optional trailing slash", () => {
    expect(resolvePageMeta({ pathname: "/spiele/" })).toMatchObject({
      path: "/spiele",
      title: "Spiele – SV Alemannia Thalexweiler",
    });
    expect(resolvePageMeta({ pathname: "/impressum" })).toMatchObject({
      path: "/Impressum",
      title: "Impressum – SV Alemannia Thalexweiler",
    });
    expect(resolvePageMeta({ pathname: "/TRAINING" })).toMatchObject({
      path: "/training",
    });
    expect(resolvePageMeta({ pathname: "/news" })).toMatchObject({
      path: "/news",
      title: "News – SV Alemannia Thalexweiler",
    });
    expect(
      resolvePageMeta({ pathname: "/Datenschutzerklaerung" }),
    ).toMatchObject({ path: "/Datenschutzerklaerung" });
  });

  it("marks admin routes as noindex", () => {
    expect(resolvePageMeta({ pathname: "/admin" })).toEqual({
      title: "Admin – SV Alemannia Thalexweiler",
      description: DEFAULT_DESCRIPTION,
      robots: "noindex",
    });
    expect(resolvePageMeta({ pathname: "/admin/news/4" })?.robots).toBe(
      "noindex",
    );
  });

  it("uses the news article fields and preferred hero variant", () => {
    const meta = resolvePageMeta({
      pathname: "/news/foo",
      news: { slug: "foo", title: "Saisoneröffnung", short: "Kurzbeschreibung" },
      heroVariants: { "800w": "/media/news/a/800w.webp", "1600w": "/media/news/a/1600w.webp" },
    });
    expect(meta).toEqual({
      path: "/news/foo",
      url: `${SITE_ORIGIN}/news/foo`,
      title: "Saisoneröffnung – SV Alemannia Thalexweiler",
      description: "Kurzbeschreibung",
      type: "article",
      image: `${SITE_ORIGIN}/media/news/a/1600w.webp`,
    });
  });

  it("falls back through hero variants to the default image", () => {
    const base = { slug: "foo", title: "T", short: "S" };
    const withW800 = resolvePageMeta({
      pathname: "/news/foo/",
      news: base,
      heroVariants: { "800w": "/media/800.webp", "1600w": "" },
    });
    expect(withW800!.image).toBe(`${SITE_ORIGIN}/media/800.webp`);

    const withFallback = resolvePageMeta({
      pathname: "/news/foo",
      news: base,
      heroVariants: { fallbackJpg: "https://cdn.example/x.jpg" },
    });
    expect(withFallback!.image).toBe("https://cdn.example/x.jpg");

    const withSvgOnly = resolvePageMeta({
      pathname: "/news/foo",
      news: base,
      heroVariants: { svg: "/media/x.svg" },
    });
    expect(withSvgOnly!.image).toBe(`${SITE_ORIGIN}/og-image.png`);

    const withoutHero = resolvePageMeta({
      pathname: "/news/foo",
      news: base,
      heroVariants: null,
    });
    expect(withoutHero!.image).toBe(`${SITE_ORIGIN}/og-image.png`);

    const relativeHero = resolvePageMeta({
      pathname: "/news/foo",
      news: base,
      heroVariants: { "800w": "media/relative.webp" },
    });
    expect(relativeHero!.image).toBe(`${SITE_ORIGIN}/media/relative.webp`);
  });

  it("returns a noindex meta for an unknown news slug", () => {
    expect(resolvePageMeta({ pathname: "/news/fehlt", news: null })).toEqual({
      title: "Artikel nicht gefunden – SV Alemannia Thalexweiler",
      description: DEFAULT_DESCRIPTION,
      robots: "noindex",
    });
  });

  it("returns null for unknown paths", () => {
    expect(resolvePageMeta({ pathname: "/gibts-nicht" })).toBeNull();
    expect(resolvePageMeta({ pathname: "/news/a/b" })).toBeNull();
    expect(resolvePageMeta({ pathname: "" })).toMatchObject({ path: "/" });
  });
});

describe("escapeHtml", () => {
  it("escapes markup characters", () => {
    expect(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;",
    );
  });
});

describe("injectMeta", () => {
  it("returns the template unchanged without meta", () => {
    expect(injectMeta(template, null)).toBe(template);
  });

  it("rewrites the document title and social tags and appends canonical tags", () => {
    const meta = resolvePageMeta({
      pathname: "/news/foo",
      news: { slug: "foo", title: "Der <Verein> & \"DICH\"", short: "Kurz & knapp" },
      heroVariants: { "1600w": "/media/news/a/1600w.webp" },
      origin: "https://example.test",
    });
    const html = injectMeta(template, meta);
    expect(html).toContain(
      '<title>Der &lt;Verein&gt; &amp; &quot;DICH&quot; – SV Alemannia Thalexweiler</title>',
    );
    expect(html).toContain(
      '<meta name="description" content="Kurz &amp; knapp" />',
    );
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).toContain(
      '<meta property="og:title" content="Der &lt;Verein&gt; &amp; &quot;DICH&quot; – SV Alemannia Thalexweiler" />',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://example.test/media/news/a/1600w.webp" />',
    );
    expect(html).toContain(
      '<meta name="twitter:title" content="Der &lt;Verein&gt; &amp; &quot;DICH&quot; – SV Alemannia Thalexweiler" />',
    );
    expect(html).toContain(
      '<meta property="og:url" content="https://example.test/news/foo" />',
    );
    expect(html).toContain(
      '<link rel="canonical" href="https://example.test/news/foo" />',
    );
    expect(html).not.toContain('name="robots"');
  });

  it("adds robots noindex for admin pages and no canonical without a path", () => {
    const html = injectMeta(template, resolvePageMeta({ pathname: "/admin" }));
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).toContain('<title>Admin – SV Alemannia Thalexweiler</title>');
    expect(html).not.toContain('rel="canonical"');
    expect(html).toContain('<meta property="og:type" content="website" />');
  });
});

describe("injectInitialData", () => {
  it("embeds escaped JSON in a CSP-safe meta tag before the closing head", () => {
    const html = injectInitialData(template, {
      "/api/vorstand/public": [
        { name: "A <B> & \"C\"", role: "Präsident" },
      ],
    });
    const match = html.match(
      /<meta name="gameday-initial-data" content="([^"]*)" \/>/,
    );
    expect(match).not.toBeNull();
    expect(html).toContain("gameday-initial-data");
    expect(html.indexOf("gameday-initial-data")).toBeLessThan(
      html.indexOf("</head>"),
    );
    const decoded = match![1]
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&");
    expect(JSON.parse(decoded)).toEqual({
      "/api/vorstand/public": [
        { name: "A <B> & \"C\"", role: "Präsident" },
      ],
    });
  });
});

describe("sitemapXml", () => {
  it("lists static pages and published news with lastmod", () => {
    const xml = sitemapXml("https://example.test", [
      { slug: "saisonstart-2026", publish_at: "2026-08-01T10:00:00.000Z", updated_at: "2026-08-02T10:00:00.000Z" },
      { slug: "ohne-datum", publish_at: null, updated_at: "" },
      { slug: "a&b", publish_at: "2026-01-05T00:00:00.000Z", updated_at: null },
    ]);
    expect(xml).toContain("<loc>https://example.test/</loc>");
    expect(xml).toContain("<loc>https://example.test/spiele</loc>");
    expect(xml).toContain("<loc>https://example.test/training</loc>");
    expect(xml).toContain("<loc>https://example.test/news</loc>");
    expect(xml).toContain("<loc>https://example.test/Impressum</loc>");
    expect(xml).toContain("<loc>https://example.test/Datenschutzerklaerung</loc>");
    expect(xml).toContain(
      "  <url>\n    <loc>https://example.test/news/saisonstart-2026</loc>\n    <lastmod>2026-08-02</lastmod>\n  </url>",
    );
    expect(xml).toContain(
      "  <url>\n    <loc>https://example.test/news/ohne-datum</loc>\n  </url>",
    );
    expect(xml).toContain("<loc>https://example.test/news/a&amp;b</loc>");
    expect(xml).toContain("<lastmod>2026-01-05</lastmod>");
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
  });

  it("works with defaults", () => {
    const xml = sitemapXml();
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/</loc>`);
    expect(xml).toContain("</urlset>");
  });
});
