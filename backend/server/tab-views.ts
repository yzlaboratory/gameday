export const TAB_BUCKETS = [
  "start",
  "spiele",
  "training",
  "news",
  "artikel",
] as const;

export type TabBucket = (typeof TAB_BUCKETS)[number];

function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === "/") end -= 1;
  return value.slice(0, end);
}

export function bucketForPath(pathname: unknown): TabBucket | null {
  if (typeof pathname !== "string" || pathname.length === 0) return null;
  const trimmed =
    pathname.length > 1 ? stripTrailingSlashes(pathname) : pathname;
  const normalized = trimmed.toLowerCase();
  if (normalized === "/") return "start";
  if (normalized === "/spiele") return "spiele";
  if (normalized === "/training") return "training";
  if (normalized === "/news") return "news";
  if (normalized.startsWith("/news/") && normalized.length > "/news/".length) {
    return "artikel";
  }
  return null;
}

export function utcDay(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
