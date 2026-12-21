const WEEKDAYS = ["So.", "Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa."];

export interface Kickoff {
  weekday: string;
  date: string;
  time: string;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getFullYear()}`;
}

export function formatKickoff(iso: string): Kickoff {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { weekday: "—", date: "—", time: "—" };
  }
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
  return { weekday: WEEKDAYS[date.getDay()], date: formatDate(iso), time };
}

export function formatKickoffDay(kickoff: Kickoff): string {
  return `${kickoff.weekday}, ${kickoff.date}`;
}
