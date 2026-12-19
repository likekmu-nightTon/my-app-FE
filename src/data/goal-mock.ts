import type { GoalKind } from '../types/finance';

export const goalLabels = {
  TRAVEL: '여행', ELECTRONICS: '전자기기', EMERGENCY: '비상금', EDUCATION: '교육 · 자기계발', SHOPPING: '쇼핑', OTHER: '기타',
} as const satisfies Record<GoalKind, string>;
export type GoalCategory = typeof goalLabels[GoalKind];
export const GOAL_CATEGORIES = Object.values(goalLabels);
export const goalCode = (label: GoalCategory) =>
  (Object.keys(goalLabels) as GoalKind[]).find((k) => goalLabels[k] === label)!;
