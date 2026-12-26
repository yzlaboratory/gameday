import { useEffect, useState } from "react";
import logo from "../assets/logo.svg";
import type { SeasonalBanner, TrainingSlot } from "../data/training";

interface MediaPayload {
  id: number;
  variants: Record<string, string>;
  mimeType: string;
}

interface ServerNews {
  id: number;
  slug: string;
  title: string;
  tag: string;
  short: string;
  longHtml: string;
  publishAt: string | null;
  createdAt: string;
  hero: MediaPayload | null;
}

interface ServerSponsor {
  id: number;
  name: string;
  tagline: string | null;
  linkUrl: string;
  logoHasOwnBackground: boolean;
  weight: number;
  displayOrder: number;
  logo: MediaPayload | null;
}

interface ServerVorstand {
  id: number;
  name: string;
  role: string;
  email: string | null;
  phone: string | null;
  portrait: MediaPayload | null;
}

export interface PublicNewsImage {
  src: string;
  srcSet?: string;
}

export interface PublicNewsItem {
  id: number;
  path: string;
  title: string;
  tag: string;
  short: string;
  longHtml: string;
  date: string;
  image: PublicNewsImage | null;
}

export interface PublicSponsor {
  Name: string;
  Title: string;
  Link: string;
  ImageUrl: string;
  hasBackground: boolean;
  money: number;
  order: number;
}

export interface PublicVorstandMember {
  name: string;
  title: string;
  mail: string;
  phone: string;
  imageSrc: string | null;
}

export function newsImage(hero: MediaPayload | null): PublicNewsImage | null {
  if (!hero) return null;
  const variants = hero.variants;
  const src =
    variants["800w"] ||
    variants["1600w"] ||
    variants["400w"] ||
    variants.fallbackJpg ||
    null;
  if (!src) return null;
  const candidates = [
    ["400w", variants["400w"]],
    ["800w", variants["800w"]],
    ["1600w", variants["1600w"]],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));
  const srcSet =
    candidates.length > 1
      ? candidates.map(([width, url]) => `${url} ${width}`).join(", ")
      : undefined;
  return srcSet ? { src, srcSet } : { src };
}

export function bestSponsorLogo(media: MediaPayload | null): string {
  if (!media) return logo;
  return (
    media.variants.svg ||
    media.variants["400w"] ||
    media.variants["200w"] ||
    logo
  );
}

export function bestPortrait(media: MediaPayload | null): string | null {
  if (!media) return null;
  return (
    media.variants["320w"] ||
    media.variants["640w"] ||
    media.variants["160w"] ||
    null
  );
}

function toPublicNews(n: ServerNews): PublicNewsItem {
  return {
    id: n.id,
    path: n.slug,
    title: n.title,
    tag: n.tag,
    short: n.short,
    longHtml: n.longHtml,
    date: n.publishAt ?? n.createdAt,
    image: newsImage(n.hero),
  };
}

function toPublicSponsor(s: ServerSponsor): PublicSponsor {
  return {
    Name: s.name,
    Title: s.tagline ?? "",
    Link: s.linkUrl,
    ImageUrl: bestSponsorLogo(s.logo),
    hasBackground: s.logoHasOwnBackground,
    money: s.weight,
    order: s.displayOrder,
  };
}

function toPublicVorstand(v: ServerVorstand): PublicVorstandMember {
  return {
    name: v.name,
    title: v.role,
    mail: v.email ?? "",
    phone: v.phone ?? "",
    imageSrc: bestPortrait(v.portrait),
  };
}

const requestCache = new Map<string, Promise<unknown>>();
const resolvedCache = new Map<string, unknown>();

export function readInitialData<T>(url: string): T | null {
  if (typeof document === "undefined") return null;
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="gameday-initial-data"]',
  );
  if (!meta?.content) return null;
  try {
    const data = JSON.parse(meta.content) as Record<string, unknown>;
    return url in data ? (data[url] as T) : null;
  } catch {
    return null;
  }
}

function readCachedJson<T>(url: string): T | null {
  if (resolvedCache.has(url)) return resolvedCache.get(url) as T;
  return readInitialData<T>(url);
}

function setIfChanged<T>(
  setData: (updater: (current: T) => T) => void,
  next: T,
) {
  setData((current) =>
    JSON.stringify(current) === JSON.stringify(next) ? current : next,
  );
}

function fetchJson<T>(url: string): Promise<T> {
  const cached = requestCache.get(url);
  if (cached) return cached as Promise<T>;
  const request = fetch(url, { credentials: "same-origin" })
    .then((res) => {
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return res.json() as Promise<T>;
    })
    .then((rows) => {
      resolvedCache.set(url, rows);
      return rows;
    })
    .catch((error) => {
      requestCache.delete(url);
      resolvedCache.delete(url);
      throw error;
    });
  requestCache.set(url, request);
  return request;
}

export function usePublicNews(): PublicNewsItem[] | null {
  const [data, setData] = useState<PublicNewsItem[] | null>(() => {
    const rows = readCachedJson<ServerNews[]>("/api/news/public");
    return rows ? rows.map(toPublicNews) : null;
  });
  useEffect(() => {
    fetchJson<ServerNews[]>("/api/news/public")
      .then((rows) => setIfChanged(setData, rows.map(toPublicNews)))
      .catch(() => setData((current) => current ?? []));
  }, []);
  return data;
}

export function usePublicNewsBySlug(
  slug: string,
): PublicNewsItem | null | undefined {
  const url = `/api/news/public/${encodeURIComponent(slug)}`;
  const [data, setData] = useState<PublicNewsItem | null | undefined>(() => {
    const cached = readCachedJson<ServerNews>(url);
    return cached ? toPublicNews(cached) : undefined;
  });
  useEffect(() => {
    fetchJson<ServerNews>(url)
      .then((n) => setIfChanged(setData, toPublicNews(n)))
      .catch(() => setData((current) => current ?? null));
  }, [url]);
  return data;
}

export function usePublicSponsors(): PublicSponsor[] | null {
  const [data, setData] = useState<PublicSponsor[] | null>(() => {
    const rows = readCachedJson<ServerSponsor[]>("/api/sponsors/public");
    return rows ? rows.map(toPublicSponsor) : null;
  });
  useEffect(() => {
    fetchJson<ServerSponsor[]>("/api/sponsors/public")
      .then((rows) => setIfChanged(setData, rows.map(toPublicSponsor)))
      .catch(() => setData((current) => current ?? []));
  }, []);
  return data;
}

export function usePublicVorstand(): PublicVorstandMember[] | null {
  const [data, setData] = useState<PublicVorstandMember[] | null>(() => {
    const rows = readCachedJson<ServerVorstand[]>("/api/vorstand/public");
    return rows ? rows.map(toPublicVorstand) : null;
  });
  useEffect(() => {
    fetchJson<ServerVorstand[]>("/api/vorstand/public")
      .then((rows) => setIfChanged(setData, rows.map(toPublicVorstand)))
      .catch(() => setData((current) => current ?? []));
  }, []);
  return data;
}

export interface PublicSocialItem {
  media_url: string;
  caption: string;
  permalink: string;
  timestamp: string;
  media_type: string;
  media_product_type: string;
  children?: { data: Array<{ media_url: string; media_type: string }> };
}

export function usePublicInstagram(): PublicSocialItem[] | null {
  const [data, setData] = useState<PublicSocialItem[] | null>(() => {
    const cached = readCachedJson<PublicSocialItem[]>("/api/instagram");
    return cached ? (Array.isArray(cached) ? cached : []) : null;
  });
  useEffect(() => {
    fetchJson<PublicSocialItem[]>("/api/instagram")
      .then((items) => setIfChanged(setData, Array.isArray(items) ? items : []))
      .catch(() => setData((current) => current ?? []));
  }, []);
  return data;
}

export interface PublicTrainingData {
  slots: TrainingSlot[];
  banner: SeasonalBanner;
}

function normalizeTraining(data: PublicTrainingData): PublicTrainingData {
  return {
    slots: data.slots ?? [],
    banner: data.banner ?? { message: null },
  };
}

export function usePublicTraining(): PublicTrainingData | null {
  const [data, setData] = useState<PublicTrainingData | null>(() => {
    const cached = readCachedJson<PublicTrainingData>("/api/training/public");
    return cached ? normalizeTraining(cached) : null;
  });
  useEffect(() => {
    fetchJson<PublicTrainingData>("/api/training/public")
      .then((next) => setIfChanged(setData, normalizeTraining(next)))
      .catch(() =>
        setData(
          (current) => current ?? { slots: [], banner: { message: null } },
        ),
      );
  }, []);
  return data;
}
