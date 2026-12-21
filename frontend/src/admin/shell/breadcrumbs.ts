import { CLUB_SHORT } from "./club";

const SEGMENT_LABELS: Record<string, string> = {
  admin: CLUB_SHORT,
  news: "News",
  sponsors: "Sponsoren",
  vorstand: "Vorstand",
  admins: "Administratoren",
  new: "Neu",
  events: "Termine",
  media: "Mediathek",
  members: "Mitglieder",
  training: "Training",
  public: "Website-Vorschau",
};

export function breadcrumbsFor(pathname: string): string[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return [CLUB_SHORT];

  const crumbs: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const known = SEGMENT_LABELS[seg];
    if (known) {
      crumbs.push(known);
      continue;
    }
    if (/^\d+$/.test(seg)) {
      crumbs.push("Bearbeiten");
      continue;
    }
    crumbs.push(seg);
  }
  return crumbs;
}
