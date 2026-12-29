const MONTHS_DE_LONG = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

const WEEKDAYS_DE = [
  "Sonntag",
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
];

export function formatLongDate(date: Date): string {
  const wd = WEEKDAYS_DE[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_DE_LONG[date.getMonth()];
  return `${wd}, ${day}. ${month}`;
}
