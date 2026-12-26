export const SITE_ORIGIN = "https://svthalexweiler.de";

export const DEFAULT_DESCRIPTION =
  "SV Alemannia Thalexweiler – Fußballverein aus Thalexweiler bei Lebach: Spielplan, Tabelle, Training, News, Sponsoren und Vorstand.";

const DEFAULT_IMAGE = "/og-image.png";

export interface NewsMetaRow {
  slug: string;
  title: string;
  short: string;
  publish_at?: string | null;
  updated_at?: string | null;
  hero_media_id?: number | null;
}

export type HeroVariants = Record<string, string> | null;

export interface PageMeta {
  path?: string;
  url?: string;
  title: string;
  description: string;
  type?: string;
  image?: string;
  robots?: string;
}

interface StaticPage {
  path: string;
  title: string;
  description: string;
}

const STATIC_PAGES: Record<string, StaticPage> = {
  "/": {
    path: "/",
    title: "SV Alemannia Thalexweiler",
    description: DEFAULT_DESCRIPTION,
  },
  "/spiele": {
    path: "/spiele",
    title: "Spiele – SV Alemannia Thalexweiler",
    description:
      "Kommende Spiele der ersten Mannschaft des SV Alemannia Thalexweiler mit Terminen und Gegnern.",
  },
  "/training": {
    path: "/training",
    title: "Training – SV Alemannia Thalexweiler",
    description:
      "Trainingszeiten und Ansprechpartner der Mannschaften des SV Alemannia Thalexweiler.",
  },
  "/news": {
    path: "/news",
    title: "News – SV Alemannia Thalexweiler",
    description:
      "Neuigkeiten, Berichte und Instagram-Beiträge des SV Alemannia Thalexweiler.",
  },
  "/impressum": {
    path: "/Impressum",
    title: "Impressum – SV Alemannia Thalexweiler",
    description: "Impressum und Kontakt des SV Alemannia Thalexweiler.",
  },
  "/datenschutzerklaerung": {
    path: "/Datenschutzerklaerung",
    title: "Datenschutzerklärung – SV Alemannia Thalexweiler",
    description: "Datenschutzerklärung des SV Alemannia Thalexweiler.",
  },
};

const ADMIN_META: PageMeta = {
  title: "Admin – SV Alemannia Thalexweiler",
  description: DEFAULT_DESCRIPTION,
  robots: "noindex",
};

const ARTICLE_NOT_FOUND_META: PageMeta = {
  title: "Artikel nicht gefunden – SV Alemannia Thalexweiler",
  description: DEFAULT_DESCRIPTION,
  robots: "noindex",
};

function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === "/") end -= 1;
  return value.slice(0, end);
}

function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  const trimmed =
    pathname.length > 1 ? stripTrailingSlashes(pathname) : pathname;
  return trimmed.toLowerCase();
}

function absoluteUrl(origin: string, value: string | null | undefined): string {
  if (!value) return `${origin}${DEFAULT_IMAGE}`;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return `${origin}${value}`;
  return `${origin}/${value}`;
}

function heroImage(variants: HeroVariants): string {
  if (!variants) return DEFAULT_IMAGE;
  return (
    variants["1600w"] ||
    variants["800w"] ||
    variants.fallbackJpg ||
    DEFAULT_IMAGE
  );
}

function newsMeta(
  row: NewsMetaRow,
  heroVariants: HeroVariants,
  origin: string,
): PageMeta {
  const pagePath = `/news/${row.slug}`;
  return {
    path: pagePath,
    url: `${origin}${pagePath}`,
    title: `${row.title} – SV Alemannia Thalexweiler`,
    description: row.short,
    type: "article",
    image: absoluteUrl(origin, heroImage(heroVariants)),
  };
}

export function resolvePageMeta({
  pathname,
  news = null,
  heroVariants = null,
  origin = SITE_ORIGIN,
}: {
  pathname: string;
  news?: NewsMetaRow | null;
  heroVariants?: HeroVariants;
  origin?: string;
}): PageMeta | null {
  const normalized = normalizePath(pathname);

  if (normalized === "/admin" || normalized.startsWith("/admin/")) {
    return { ...ADMIN_META };
  }

  const staticPage = STATIC_PAGES[normalized];
  if (staticPage) {
    return {
      ...staticPage,
      url: `${origin}${staticPage.path}`,
      type: "website",
      image: absoluteUrl(origin, DEFAULT_IMAGE),
    };
  }

  const newsMatch = /^\/news\/([^/]+)$/.exec(normalized);
  if (newsMatch) {
    if (!news) return { ...ARTICLE_NOT_FOUND_META };
    return newsMeta(news, heroVariants, origin);
  }

  return null;
}

export function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function replaceMetaContent(
  html: string,
  attr: string,
  key: string,
  value: string,
): string {
  const pattern = new RegExp(
    String.raw`(<meta\s+${attr}="${key}"\s+content=")[^"]*(")`,
  );
  return html.replace(
    pattern,
    (_match, before: string, after: string) =>
      `${before}${escapeHtml(value)}${after}`,
  );
}

export function injectMeta(
  html: string,
  meta: PageMeta | null | undefined,
): string {
  if (!meta) return html;
  const url = meta.url || null;
  let out = html.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(meta.title)}</title>`,
  );
  out = replaceMetaContent(out, "name", "description", meta.description);
  out = replaceMetaContent(
    out,
    "property",
    "og:type",
    meta.type || "website",
  );
  out = replaceMetaContent(out, "property", "og:title", meta.title);
  out = replaceMetaContent(out, "property", "og:description", meta.description);
  out = replaceMetaContent(out, "property", "og:image", meta.image || "");
  out = replaceMetaContent(out, "name", "twitter:title", meta.title);
  out = replaceMetaContent(
    out,
    "name",
    "twitter:description",
    meta.description,
  );
  out = replaceMetaContent(out, "name", "twitter:image", meta.image || "");

  const extra: string[] = [];
  if (url) {
    extra.push(
      `<meta property="og:url" content="${escapeHtml(url)}" />`,
      `<link rel="canonical" href="${escapeHtml(url)}" />`,
    );
  }
  if (meta.robots) {
    extra.push(
      `<meta name="robots" content="${escapeHtml(meta.robots)}" />`,
    );
  }
  if (extra.length) {
    out = out.replace("</head>", `    ${extra.join("\n    ")}\n  </head>`);
  }
  return out;
}

export function injectInitialData(
  html: string,
  data: Record<string, unknown>,
): string {
  return html.replace(
    "</head>",
    `    <meta name="gameday-initial-data" content="${escapeHtml(JSON.stringify(data))}" />\n  </head>`,
  );
}

export interface SitemapRow {
  slug: string;
  publish_at?: string | null;
  updated_at?: string | null;
}

export function sitemapXml(
  origin = SITE_ORIGIN,
  newsRows: SitemapRow[] = [],
): string {
  const urls: { loc: string; lastmod?: string }[] = [];
  for (const page of Object.values(STATIC_PAGES)) {
    urls.push({ loc: `${origin}${page.path}` });
  }
  for (const row of newsRows) {
    const lastmod = (row.updated_at || row.publish_at || "").slice(0, 10);
    urls.push({
      loc: `${origin}/news/${row.slug}`,
      lastmod: lastmod || undefined,
    });
  }
  const entries = urls
    .map(({ loc, lastmod }) => {
      const parts = [`<loc>${escapeHtml(loc)}</loc>`];
      if (lastmod) parts.push(`<lastmod>${lastmod}</lastmod>`);
      return `  <url>\n    ${parts.join("\n    ")}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}
