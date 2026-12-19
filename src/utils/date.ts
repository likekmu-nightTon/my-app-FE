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
