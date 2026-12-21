export const SITE_ORIGIN = "https://svthalexweiler.de";

export const DEFAULT_DESCRIPTION =
  "SV Alemannia Thalexweiler – Fußballverein aus Thalexweiler bei Lebach: Spielplan, Tabelle, Training, News, Sponsoren und Vorstand.";

const DEFAULT_IMAGE = "/og-image.png";

const STATIC_PAGES = {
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

const ADMIN_META = {
  title: "Admin – SV Alemannia Thalexweiler",
  description: DEFAULT_DESCRIPTION,
  robots: "noindex",
};

const ARTICLE_NOT_FOUND_META = {
  title: "Artikel nicht gefunden – SV Alemannia Thalexweiler",
  description: DEFAULT_DESCRIPTION,
  robots: "noindex",
};

function normalizePath(pathname) {
  if (!pathname) return "/";
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return trimmed.toLowerCase();
}

function absoluteUrl(origin, value) {
  if (!value) return `${origin}${DEFAULT_IMAGE}`;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return `${origin}${value}`;
  return `${origin}/${value}`;
}

function heroImage(variants) {
  if (!variants) return DEFAULT_IMAGE;
  return (
    variants["1600w"] ||
    variants["800w"] ||
    variants.fallbackJpg ||
    DEFAULT_IMAGE
  );
}

function newsMeta(row, heroVariants, origin) {
  const path = `/news/${row.slug}`;
  return {
    path,
    url: `${origin}${path}`,
    title: `${row.title} – SV Alemannia Thalexweiler`,
    description: row.short,
    type: "article",
    image: absoluteUrl(origin, heroImage(heroVariants)),
  };
}

export function resolvePageMeta({ pathname, news = null, heroVariants = null, origin = SITE_ORIGIN }) {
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

  const newsMatch = normalized.match(/^\/news\/([^/]+)$/);
  if (newsMatch) {
    if (!news) return { ...ARTICLE_NOT_FOUND_META };
    return newsMeta(news, heroVariants, origin);
  }

  return null;
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function replaceMetaContent(html, attr, key, value) {
  const pattern = new RegExp(
    `(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`,
  );
  return html.replace(pattern, (_match, before, after) => `${before}${escapeHtml(value)}${after}`);
}

export function injectMeta(html, meta) {
  if (!meta) return html;
  const url = meta.url || null;
  let out = html.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(meta.title)}</title>`,
  );
  out = replaceMetaContent(out, "name", "description", meta.description);
  out = replaceMetaContent(out, "property", "og:type", meta.type || "website");
  out = replaceMetaContent(out, "property", "og:title", meta.title);
  out = replaceMetaContent(out, "property", "og:description", meta.description);
  out = replaceMetaContent(out, "property", "og:image", meta.image);
  out = replaceMetaContent(out, "name", "twitter:title", meta.title);
  out = replaceMetaContent(out, "name", "twitter:description", meta.description);
  out = replaceMetaContent(out, "name", "twitter:image", meta.image);

  const extra = [];
  if (url) {
    extra.push(`<meta property="og:url" content="${escapeHtml(url)}" />`);
    extra.push(`<link rel="canonical" href="${escapeHtml(url)}" />`);
  }
  if (meta.robots) {
    extra.push(`<meta name="robots" content="${escapeHtml(meta.robots)}" />`);
  }
  if (extra.length) {
    out = out.replace("</head>", `    ${extra.join("\n    ")}\n  </head>`);
  }
  return out;
}

export function sitemapXml(origin = SITE_ORIGIN, newsRows = []) {
  const urls = [];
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
