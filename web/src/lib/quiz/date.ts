export const QUIZ_TIME_ZONE = "Asia/Colombo";

const dateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: QUIZ_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});

const displayDate = new Intl.DateTimeFormat("en-LK", {
  timeZone: QUIZ_TIME_ZONE, dateStyle: "full",
});

export function colomboDate(now = new Date()) {
  const parts = dateParts.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatQuizDate(date: string) {
  return displayDate.format(new Date(`${date}T12:00:00+05:30`));
}

export function dayOfWeek(date: string) {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

export function nextColomboMidnight(date: string) {
  return Date.parse(`${date}T00:00:00+05:30`) + 86_400_000;
}
