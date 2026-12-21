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
    if (n.status !== "draft") continue;
    const updated = new Date(n.updatedAt).getTime();
    const ageHours = (nowMs - updated) / HOUR;
    if (ageHours < 24) continue;
    items.push({
      kind: "news-draft",
      tag: "News",
      label: n.title || "(ohne Titel)",
      meta: `Entwurf seit ${Math.round(ageHours / 24)} T.`,
      action: "Prüfen & veröffentlichen",
      href: `/admin/news/${n.id}`,
      tone: "accent",
      rank: -ageHours,
    });
  }

  for (const s of sponsors) {
    if (s.status !== "active" || !s.activeUntil) continue;
    const ends = new Date(s.activeUntil).getTime();
    const daysLeft = Math.round((ends - nowMs) / DAY);
    if (daysLeft > 30) continue;
    const meta =
      daysLeft < 0
        ? `Vertrag abgelaufen vor ${Math.abs(daysLeft)} T.`
        : daysLeft === 0
          ? "Vertrag läuft heute aus"
          : `Vertrag läuft in ${daysLeft} T. aus`;
    items.push({
      kind: "sponsor-expiring",
      tag: "Sponsor",
      label: s.name,
      meta,
      action: "Verlängern oder archivieren",
      href: `/admin/sponsors/${s.id}`,
      tone: "warn",
      rank: daysLeft,
    });
  }

  for (const v of vorstand) {
    if (v.status !== "active" || v.portrait) continue;
    items.push({
      kind: "vorstand-portrait",
      tag: "Vorstand",
      label: `Portrait für ${v.name} fehlt`,
      meta: "Ein Platzhalter wird angezeigt",
      action: "Hochladen",
      href: `/admin/vorstand`,
      tone: "tertiary",
      rank: 100 + v.displayOrder,
    });
  }

  items.sort((a, b) => a.rank - b.rank);
  return items.slice(0, limit);
}
