import { categories, type Category, type Plan, type Priority } from '../types/api';

export const labels: Record<Category, string> = {
  FOOD: '식비',
  TRANSIT: '교통비',
  SUBSCRIPTION: '구독비',
  SHOPPING: '쇼핑',
  CAFE: '카페',
  SOCIAL: '약속 · 행사',
  DAILY: '생필품',
  HOBBY: '취미',
};
export const priorities: Record<Priority, string> = {
  ESSENTIAL: '필수',
  KEEP: '유지',
  REDUCE: '줄이기',
  INCREASE: '늘리기',
};
export const incomeNames = { allowance: '용돈', partTime: '아르바이트비', other: '기타 수입' };
function fill<T>(value: T) {
  return Object.fromEntries(categories.map((k) => [k, value])) as Record<Category, T>;
}
export function blankPlan(): Plan {
  return {
    income: { allowance: 0, partTime: 0, other: 0 },
    goal: null,
    last: fill(0),
    priority: fill<Priority>('KEEP'),
    budget: fill(0),
  };
}

export const eventLabels = { SOCIAL: labels.SOCIAL, FOOD: labels.FOOD, SHOPPING: '쇼핑 · 꾸밈', HOBBY: labels.HOBBY, OTHER: '기타' };

// 기존 7개 항목 계획도 입력 화면에서 두 분류를 독립적으로 편집할 수 있다.
export function editablePlan(plan: Plan): Plan {
  const empty = blankPlan();
  return { ...plan, last: { ...empty.last, ...plan.last }, priority: { ...empty.priority, ...plan.priority },
    budget: { ...empty.budget, ...plan.budget } };
}
