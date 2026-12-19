import { parseDateKey } from '@/utils/date';

// ---------------------------------------------------------------------------
// 새 목표 계산 ([새 목표] 화면과 목표 탭이 함께 쓴다)
// ---------------------------------------------------------------------------

type Input = {
  target: number;
  /** 여유 금액에서 쓸 금액 */
  fromSpare: number;
  /** 선택한 절감 방안 합계 */
  cutTotal: number;
  /** YYYY-MM-DD. 없으면 null */
  targetDate: string | null;
  /** YYYY-MM-DD */
  today: string;
  /** 이번 달 여유 금액 */
  spare: number;
};

const monthIndex = (key: string) => {
  const { year, month } = parseDateKey(key);
  return year * 12 + month;
};

/** 두 날짜 사이 일수 (to − from) */
export const daysBetween = (from: string, to: string) => {
  const a = parseDateKey(from);
  const b = parseDateKey(to);
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000);
};

/** '2027-03-31' → '2027.3.31' */
export const shortDotDate = (key: string) => {
  const { year, month, day } = parseDateKey(key);
  return `${year}.${month}.${day}`;
};

/** 남은 개월 수(최소 1)와 매달 모을 금액(원 단위 올림, 이번 달 포함). 날짜가 없으면 둘 다 null */
export function monthlyPlan(remaining: number, targetDate: string | null, today: string) {
  const months = targetDate ? Math.max(1, monthIndex(targetDate) - monthIndex(today) + 1) : null;
  const monthly = months ? Math.ceil(remaining / months) : null;
  return { months, monthly };
}

export function newGoalNumbers({ target, fromSpare, cutTotal, targetDate, today, spare }: Input) {
  const contribute = fromSpare + cutTotal;
  /** 그중 여유 금액에서 넣은 돈 / 절감 방안으로 넣은 돈 */
  const spareIn = Math.min(fromSpare, contribute);
  const cutIn = contribute - spareIn;
  const remaining = Math.max(0, target - contribute);
  const spareLeft = spare - fromSpare;
  const { months, monthly } = monthlyPlan(remaining, targetDate, today);
  const dDay = targetDate ? daysBetween(today, targetDate) : null;
  const percent = target > 0 ? Math.round((contribute * 1000) / target) / 10 : 0;
  return { contribute, spareIn, cutIn, remaining, spareLeft, months, monthly, dDay, percent };
}
