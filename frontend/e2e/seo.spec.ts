import { test, expect } from "./support/fixtures";

test.describe("SEO and delivery", () => {
  test("serves robots.txt, favicon and og-image as real files and 404s unknown assets", async ({
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(robots.headers()["content-type"]).toContain("text/plain");
    expect(await robots.text()).toContain(
      "Sitemap: https://svthalexweiler.de/sitemap.xml",
    );
    expect(await robots.text()).toContain("Disallow: /admin");

    const faviconIco = await request.get("/favicon.ico");
    expect(faviconIco.status()).toBe(200);
    expect(faviconIco.headers()["content-type"]).toMatch(/icon/);

    const faviconSvg = await request.get("/favicon.svg");
    expect(faviconSvg.status()).toBe(200);
    expect(faviconSvg.headers()["content-type"]).toContain("image/svg+xml");

    const ogImage = await request.get("/og-image.png");
    expect(ogImage.status()).toBe(200);
    expect(ogImage.headers()["content-type"]).toContain("image/png");

    const missing = await request.get("/does-not-exist.png");
    expect(missing.status()).toBe(404);
  });

  test("redirects /spende to the PayPal payment page", async ({ request }) => {
    const res = await request.get("/spende", { maxRedirects: 0 });
    expect(res.status()).toBe(302);
    expect(res.headers()["location"]).toBe(
      "https://www.paypal.com/ncp/payment/YN53MVT9G9JK8",
    );
  });

  test("sitemap.xml lists static pages and published news", async ({
    request,
  }) => {
    const news = await (await request.get("/api/news/public")).json();
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()["content-type"]).toContain("application/xml");
    const xml = await sitemap.text();
    for (const route of [
      "/",
      "/spiele",
      "/training",
      "/news",
      "/Impressum",
      "/Datenschutzerklaerung",
    ]) {
      expect(xml).toContain(`<loc>https://svthalexweiler.de${route}</loc>`);
    }
    expect(news.length).toBeGreaterThan(0);
    expect(xml).toContain(
      `<loc>https://svthalexweiler.de/news/${news[0].slug}</loc>`,
    );
  });

  test("serves route-specific titles, descriptions and Open Graph tags", async ({
    request,
  }) => {
    const home = await (await request.get("/")).text();
    expect(home).toContain("<title>SV Alemannia Thalexweiler</title>");
    expect(home).toContain('<meta property="og:type" content="website" />');
    expect(home).toContain(
      '<link rel="canonical" href="https://svthalexweiler.de/" />',
    );
    expect(home).toMatch(/<meta name="description" content="[^"]+" \/>/);

    const spiele = await (await request.get("/spiele")).text();
    expect(spiele).toContain(
      "<title>Spiele – SV Alemannia Thalexweiler</title>",
    );
    expect(spiele).toContain(
      '<meta property="og:url" content="https://svthalexweiler.de/spiele" />',
    );

    const news = await (await request.get("/news")).text();
    expect(news).toContain("<title>News – SV Alemannia Thalexweiler</title>");
    expect(news).toContain(
      '<meta property="og:url" content="https://svthalexweiler.de/news" />',
    );

    const admin = await (await request.get("/admin")).text();
    expect(admin).toContain("<title>Admin – SV Alemannia Thalexweiler</title>");
    expect(admin).toContain('<meta name="robots" content="noindex" />');
  });

  test("serves article metadata for published news and noindex for unknown slugs", async ({
    request,
  }) => {
    const news = await (await request.get("/api/news/public")).json();
    const first = news[0];
    const html = await (
      await request.get(`/news/${first.slug}`)
    ).text();
    expect(html).toContain(
      `<title>${first.title} – SV Alemannia Thalexweiler</title>`,
    );
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).toContain(
      `<meta property="og:url" content="https://svthalexweiler.de/news/${first.slug}" />`,
    );
    expect(html).toMatch(
      /<meta property="og:image" content="https:\/\/svthalexweiler\.de\/[^"]+" \/>/,
    );

    const missing = await (await request.get("/news/gibt-es-nicht")).text();
    expect(missing).toContain(
      "<title>Artikel nicht gefunden – SV Alemannia Thalexweiler</title>",
    );
    expect(missing).toContain('<meta name="robots" content="noindex" />');
  });

  test("updates the document title during client-side navigation", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("SV Alemannia Thalexweiler");
    await page.locator("header a[href='/spiele']").first().click();
    await expect(page).toHaveTitle("Spiele – SV Alemannia Thalexweiler");
    await page.locator("header a[href='/training']").first().click();
    await expect(page).toHaveTitle("Training – SV Alemannia Thalexweiler");
    await page.locator("header a[href='/news']").first().click();
    await expect(page).toHaveTitle("News – SV Alemannia Thalexweiler");
    await page.locator("footer a[href='/Impressum']").click();
    await expect(page).toHaveTitle("Impressum – SV Alemannia Thalexweiler");
    await page.locator("footer a[href='/Datenschutzerklaerung']").click();
    await expect(page).toHaveTitle(
      "Datenschutzerklärung – SV Alemannia Thalexweiler",
    );
  });

  test("public pages skip the admin session probe and use self-hosted fonts", async ({
    page,
  }) => {
    const requests: string[] = [];
    const consoleErrors: string[] = [];
    page.on("request", (req) => requests.push(req.url()));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("header a[href='/spiele']").first().click();
    await page.waitForLoadState("networkidle");
    expect(requests.filter((u) => u.includes("/api/auth/me"))).toEqual([]);
    expect(
      requests.filter(
        (u) =>
          u.includes("fonts.googleapis.com") || u.includes("fonts.gstatic.com"),
      ),
    ).toEqual([]);
    expect(
      consoleErrors.filter((text) => text.includes("401")),
    ).toEqual([]);
    const fonts = await page.evaluate(() =>
      [...document.fonts]
        .filter((font) => font.status === "loaded")
        .map((font) => font.family),
    );
    expect(fonts).toContain("Geist");
  });

  test("admin login page does not probe the session", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (req) => requests.push(req.url()));
    await page.goto("/admin/login", { waitUntil: "networkidle" });
    expect(requests.filter((u) => u.includes("/api/auth/me"))).toEqual([]);
  });

  test("preloads only the two critical public font files and keeps Newsreader out of public CSS", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text();
    const preloads = Array.from(
      html.matchAll(
        /<link rel="preload" href="([^"]+)" as="font" type="font\/woff2" crossorigin \/>/g,
      ),
    ).map((match) => match[1]);
    expect(preloads).toHaveLength(2);
    expect(preloads.some((href) => /\/Geist-latin-[^-/]+\.woff2$/.test(href))).toBe(
      true,
    );
    expect(
      preloads.some((href) => /\/GeistMono-latin-[^-/]+\.woff2$/.test(href)),
    ).toBe(true);
    expect(preloads.some((href) => href.includes("latin-ext"))).toBe(false);
    const cssPath = html.match(/\/assets\/index-[^"]+\.css/)?.[0];
    expect(cssPath).toBeTruthy();
    const css = await (await request.get(cssPath!)).text();
    expect(css).not.toContain("Newsreader-latin");
    expect(css).not.toContain("Newsreader-Italic");
    expect(css).toContain("Geist Fallback");
    expect(css).toContain("Geist Mono Fallback");
    expect(css).toContain("font-display:optional");
  });

  test("embeds initial data for local content and a warm Instagram cache", async ({
    request,
  }) => {
    await request.get("/api/instagram");
    const decode = (html: string) => {
      const match = html.match(
        /<meta name="gameday-initial-data" content="([^"]*)" \/>/,
      );
      expect(match).not.toBeNull();
      const raw = match![1]
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&");
      return JSON.parse(raw) as Record<string, unknown>;
    };
    const news = decode(await (await request.get("/news")).text());
    expect(Array.isArray(news["/api/instagram"])).toBe(true);
    expect(Array.isArray(news["/api/news/public"])).toBe(true);
    expect(Array.isArray(news["/api/sponsors/public"])).toBe(true);
    const home = decode(await (await request.get("/")).text());
    expect(Array.isArray(home["/api/instagram"])).toBe(true);
    expect(Array.isArray(home["/api/news/public"])).toBe(true);
    expect(Array.isArray(home["/api/sponsors/public"])).toBe(true);
    expect(Array.isArray(home["/api/vorstand/public"])).toBe(true);
    expect(Array.isArray(home["/api/training/public"])).toBe(false);
    expect(
      (home["/api/training/public"] as { slots: unknown[] }).slots.length,
    ).toBeGreaterThan(0);
    const impressum = decode(await (await request.get("/Impressum")).text());
    expect(Array.isArray(impressum["/api/vorstand/public"])).toBe(true);
    const spiele = decode(await (await request.get("/spiele")).text());
    expect(Array.isArray(spiele["/api/sponsors/public"])).toBe(true);
  });

  test("compresses text responses and caches hashed assets immutably", async ({
    request,
  }) => {
    const home = await request.get("/", {
      headers: { "Accept-Encoding": "gzip, br" },
    });
    expect(home.headers()["content-encoding"]).toMatch(/gzip|br/);
    expect(home.headers()["cache-control"]).toBe("no-cache");
    const html = await home.text();
    const scriptPath = html.match(/\/assets\/index-[^"]+\.js/)?.[0];
    expect(scriptPath).toBeTruthy();
    const js = await request.get(scriptPath!, {
      headers: { "Accept-Encoding": "gzip, br" },
    });
    expect(js.status()).toBe(200);
    expect(js.headers()["cache-control"]).toBe(
      "public, max-age=31536000, immutable",
    );
    expect(js.headers()["content-encoding"]).toMatch(/gzip|br/);
  });
});
