import type { News, Sponsor, Vorstand } from "../../types";

export type TodoKind = "news-draft" | "sponsor-expiring" | "vorstand-portrait";

export interface TodoItem {
  kind: TodoKind;
  tag: string;
  label: string;
  meta: string;
  action: string;
  href: string;
  tone: "accent" | "warn" | "tertiary";
  rank: number;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const SPONSOR_EXPIRY_WINDOW_DAYS = 30;

function draftTodo(n: News, nowMs: number): TodoItem | null {
  if (n.status !== "draft") return null;
  const updated = new Date(n.updatedAt).getTime();
  const ageHours = (nowMs - updated) / HOUR;
  if (ageHours < 24) return null;
  return {
    kind: "news-draft",
    tag: "News",
    label: n.title || "(ohne Titel)",
    meta: `Entwurf seit ${Math.round(ageHours / 24)} T.`,
    action: "Prüfen & veröffentlichen",
    href: `/admin/news/${n.id}`,
    tone: "accent",
    rank: -ageHours,
  };
}

function sponsorExpiryMeta(daysLeft: number): string {
  if (daysLeft < 0) return `Vertrag abgelaufen vor ${Math.abs(daysLeft)} T.`;
  if (daysLeft === 0) return "Vertrag läuft heute aus";
  return `Vertrag läuft in ${daysLeft} T. aus`;
}

function sponsorTodo(s: Sponsor, nowMs: number): TodoItem | null {
  if (s.status !== "active" || !s.activeUntil) return null;
  const ends = new Date(s.activeUntil).getTime();
  const daysLeft = Math.round((ends - nowMs) / DAY);
  if (daysLeft > SPONSOR_EXPIRY_WINDOW_DAYS) return null;
  return {
    kind: "sponsor-expiring",
    tag: "Sponsor",
    label: s.name,
    meta: sponsorExpiryMeta(daysLeft),
    action: "Verlängern oder archivieren",
    href: `/admin/sponsors/${s.id}`,
    tone: "warn",
    rank: daysLeft,
  };
}

function portraitTodo(v: Vorstand): TodoItem | null {
  if (v.status !== "active" || v.portrait) return null;
  return {
    kind: "vorstand-portrait",
    tag: "Vorstand",
    label: `Portrait für ${v.name} fehlt`,
    meta: "Ein Platzhalter wird angezeigt",
    action: "Hochladen",
    href: `/admin/vorstand`,
    tone: "tertiary",
    rank: 100 + v.displayOrder,
  };
}

export function deriveTodos(
  news: News[],
  sponsors: Sponsor[],
  vorstand: Vorstand[],
  now: Date = new Date(),
  limit: number = 5,
): TodoItem[] {
  const items: TodoItem[] = [];
  const nowMs = now.getTime();

  for (const n of news) {
    const item = draftTodo(n, nowMs);
    if (item) items.push(item);
  }

  for (const s of sponsors) {
    const item = sponsorTodo(s, nowMs);
    if (item) items.push(item);
  }

  for (const v of vorstand) {
    const item = portraitTodo(v);
    if (item) items.push(item);
  }

  items.sort((a, b) => a.rank - b.rank);
  return items.slice(0, limit);
}
