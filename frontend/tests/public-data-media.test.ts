import { describe, it, expect } from "vitest";
import {
  bestPortrait,
  bestSponsorLogo,
  newsImage,
} from "../src/utilities/publicData";

const media = (variants: Record<string, string>) => ({
  id: 1,
  variants,
  mimeType: "image/webp",
});

describe("newsImage", () => {
  it("returns null when there is no hero and uses an svg hero as fallback", () => {
    expect(newsImage(null)).toBeNull();
    expect(newsImage(media({}))).toBeNull();
    expect(newsImage(media({ svg: "/media/hero.svg" }))).toEqual({
      src: "/media/hero.svg",
    });
  });

  it("prefers 800w as src and builds a srcset from raster variants", () => {
    const image = newsImage(
      media({
        "400w": "/media/a/400w.webp",
        "800w": "/media/a/800w.webp",
        "1600w": "/media/a/1600w.webp",
        fallbackJpg: "/media/a/fallback.jpg",
      }),
    );
    expect(image).toEqual({
      src: "/media/a/800w.webp",
      srcSet:
        "/media/a/400w.webp 400w, /media/a/800w.webp 800w, /media/a/1600w.webp 1600w",
    });
  });

  it("falls back to other raster keys and omits srcset for a single candidate", () => {
    expect(newsImage(media({ fallbackJpg: "/media/a/fallback.jpg" }))).toEqual({
      src: "/media/a/fallback.jpg",
    });
    expect(newsImage(media({ "1600w": "/media/a/1600w.webp" }))).toEqual({
      src: "/media/a/1600w.webp",
    });
    expect(newsImage(media({ "400w": "/media/a/400w.webp" }))).toEqual({
      src: "/media/a/400w.webp",
    });
    expect(
      newsImage(media({ "400w": "/a.webp", "800w": "/b.webp" })),
    ).toMatchObject({ src: "/b.webp" });
  });
});

describe("bestPortrait", () => {
  it("returns null when no portrait is uploaded", () => {
    expect(bestPortrait(null)).toBeNull();
  });

  it("prefers 320w, then 640w, then 160w", () => {
    expect(
      bestPortrait(
        media({ "160w": "/p/160.webp", "320w": "/p/320.webp", "640w": "/p/640.webp" }),
      ),
    ).toBe("/p/320.webp");
    expect(
      bestPortrait(media({ "160w": "/p/160.webp", "640w": "/p/640.webp" })),
    ).toBe("/p/640.webp");
    expect(bestPortrait(media({ "160w": "/p/160.webp" }))).toBe("/p/160.webp");
    expect(bestPortrait(media({}))).toBeNull();
  });
});

describe("bestSponsorLogo", () => {
  it("prefers svg, then 400w, then 200w, and falls back to the club crest", () => {
    expect(
      bestSponsorLogo(
        media({ svg: "/s/logo.svg", "400w": "/s/400.webp" }),
      ),
    ).toBe("/s/logo.svg");
    expect(bestSponsorLogo(media({ "400w": "/s/400.webp", "200w": "/s/200.webp" }))).toBe(
      "/s/400.webp",
    );
    expect(bestSponsorLogo(media({ "200w": "/s/200.webp" }))).toBe("/s/200.webp");
    expect(bestSponsorLogo(null)).toBeTruthy();
  });
});
