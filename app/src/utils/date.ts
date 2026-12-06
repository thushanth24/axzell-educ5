export const quizTimezone = 'Asia/Colombo';
const sriLankaOffset = 330 * 60_000;
const day = 86_400_000;
const colomboClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: quizTimezone, year: 'numeric', month: '2-digit', day: '2-digit',
});
const quizDateLabel = new Intl.DateTimeFormat('ta-LK-u-nu-latn', {
  timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

// Daily quizzes operate on the contemporary Sri Lankan calendar (UTC+05:30).
export function colomboDate(now = new Date()) {
  if (typeof colomboClock.formatToParts === 'function') {
    const parts = colomboClock.formatToParts(now);
    const find = (type: string) => parts.find((part) => part.type === type)?.value;
    return `${find('year')}-${find('month')}-${find('day')}`;
  }
  return new Date(now.getTime() + sriLankaOffset).toISOString().slice(0, 10);
}

export function isQuizDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function nextColomboMidnight(now = new Date()) {
  return Date.parse(colomboDate(now)) + day - sriLankaOffset;
}

export function dayOfWeek(date: string) {
  return new Date(date).getUTCDay();
}

export function formatQuizDate(date: string) {
  const time = Date.parse(date);
  return Number.isFinite(time) ? quizDateLabel.format(time) : date;
}
