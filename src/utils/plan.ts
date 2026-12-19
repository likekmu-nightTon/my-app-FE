import type { FixedCycle } from '@/data/plan-mock';

export const CYCLE_LABELS: Record<FixedCycle, string> = { yearly: '매년', monthly: '매달', weekly: '매주' };

/** 세그먼트 순서 */
export const CYCLES: FixedCycle[] = ['yearly', 'monthly', 'weekly'];

const WEEKDAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'];

/** 주기별 결제일 선택지 (값: 매달 1~31 / 매주 0=월~6=일 / 매년 1~12) */
export function paydayOptions(cycle: FixedCycle): number[] {
  if (cycle === 'weekly') return [0, 1, 2, 3, 4, 5, 6];
  if (cycle === 'yearly') return Array.from({ length: 12 }, (_, i) => i + 1);
  return Array.from({ length: 31 }, (_, i) => i + 1);
}

/** 25 → "25일", 4 → "금요일", 3 → "3월" */
export function paydayLabel(cycle: FixedCycle, value: number) {
  if (cycle === 'weekly') return `${WEEKDAY_NAMES[value] ?? ''}요일`;
  if (cycle === 'yearly') return `${value}월`;
  return `${value}일`;
}

/** "매달 25일" / "매주 금요일" / "매년 3월" */
export const scheduleLabel = (cycle: FixedCycle, value: number) =>
  `${CYCLE_LABELS[cycle]} ${paydayLabel(cycle, value)}`;
