export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** (2026, 12, 5) → '2026-12-05' */
export const dateKey = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`;

/** '2026-12-05' → { year, month, day, weekday(0=일) } */
export const parseDateKey = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day, weekday: new Date(year, month - 1, day).getDay() };
};

/** '2026-12-25' → '금' */
export const weekdayOf = (key: string) => WEEKDAYS[parseDateKey(key).weekday];

/** 1일의 요일(0=일)과 그 달 일수 */
export const monthInfo = (year: number, month: number) => ({
  firstWeekday: new Date(year, month - 1, 1).getDay(),
  days: new Date(year, month, 0).getDate(),
});

/** '2026-12-22' → '2026. 12. 22 (화)' */
export const formatDotDate = (key: string) => {
  const { year, month, day } = parseDateKey(key);
  return `${year}. ${pad(month)}. ${pad(day)} (${weekdayOf(key)})`;
};

/** '2026. 12. 22 (화)' → '2026-12-22'. 형식이 다르면 null */
export const parseDotDate = (text: string) => {
  const m = text.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  return m ? dateKey(Number(m[1]), Number(m[2]), Number(m[3])) : null;
};

export const todayKey = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
export const defaultDay = (month: string) => (todayKey().startsWith(month) ? todayKey() : month + '-01');
export const dDay = (days: number) => (days === 0 ? 'D-Day' : days > 0 ? 'D-' + days : 'D+' + -days);
export function shifted(month: string, delta: number) {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return date.getFullYear() < 1000 || date.getFullYear() > 9999
    ? month
    : dateKey(date.getFullYear(), date.getMonth() + 1, 1).slice(0, 7);
}
