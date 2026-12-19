import type { GoalSummary } from './mock';
import type { IncomeKind } from '../types/finance';

export const incomeLabels = {
  PART_TIME: '알바 · 급여', ALLOWANCE: '용돈', SECONDHAND: '중고거래',
  SCHOLARSHIP: '장학금 · 상금', CASHBACK: '캐시백 · 환급', OTHER: '기타',
} as const satisfies Record<IncomeKind, string>;
export type IncomeCategory = typeof incomeLabels[IncomeKind];
export const INCOME_CATEGORIES = Object.values(incomeLabels);
export const incomeCode = (label: IncomeCategory) =>
  (Object.keys(incomeLabels) as IncomeKind[]).find((k) => incomeLabels[k] === label)!;

const percentOf = (saved: number, target: number) => target > 0 ? Math.round((saved * 1000) / target) / 10 : 0;

/** 목표에 add 원을 반영했을 때의 달성률 변화 */
export const goalProgress = (goal: GoalSummary, add: number) => {
  const afterSaved = goal.saved + add;
  return {
    before: percentOf(goal.saved, goal.target),
    after: percentOf(afterSaved, goal.target),
    remaining: Math.max(0, goal.target - afterSaved),
    reached: afterSaved >= goal.target,
  };
};

export type IncomeResultParams = { id: string; month: string; version: string };
