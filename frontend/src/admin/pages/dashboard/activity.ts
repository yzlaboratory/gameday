import type { News, Sponsor, Vorstand } from "../../types";

export type ActivityKind = "news" | "sponsor" | "vorstand";

export interface ActivityItem {
  kind: ActivityKind;
  noun: string;
  title: string;
  at: string;
  href: string;
}

export function mergeActivity(
  news: News[],
  sponsors: Sponsor[],
  vorstand: Vorstand[],
  limit: number = 10,
): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const n of news) {
    items.push({
      kind: "news",
      noun: "Meldung",
      title: n.title,
      at: n.updatedAt,
      href: `/admin/news/${n.id}`,
    });
  }
  for (const s of sponsors) {
    items.push({
      kind: "sponsor",
      noun: "Sponsor",
      title: s.name,
      at: s.updatedAt,
      href: `/admin/sponsors/${s.id}`,
    });
  }
  for (const v of vorstand) {
    items.push({
      kind: "vorstand",
      noun: "Vorstand",
      title: v.name,
      at: v.updatedAt,
      href: `/admin/vorstand`,
    });
  }

  items.sort((a, b) => {
    if (a.at < b.at) return 1;
    if (a.at > b.at) return -1;
    return 0;
  });
  return items.slice(0, limit);
}
