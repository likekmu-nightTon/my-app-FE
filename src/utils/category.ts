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
// 직접 입력도 예시 계획처럼 시작한다. 약속 예산을 설정하기 전에는 월 여유 금액을 쓴다.
function fill<T>(value: T) {
  const keys = categories.filter((k) => k !== 'SOCIAL');
  return Object.fromEntries(keys.map((k) => [k, value])) as Record<(typeof keys)[number], T>;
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

// 편집한 항목만 세 필드에 함께 추가한다. 직접 입력한 0원도 유효한 예산이다.
export function editCategory(plan: Plan, key: Category, change: { last?: number; priority?: Priority; budget?: number }): Plan {
  return {
    ...plan,
    last: { ...plan.last, [key]: change.last ?? plan.last[key] ?? 0 },
    priority: { ...plan.priority, [key]: change.priority ?? plan.priority[key] ?? 'KEEP' },
    budget: { ...plan.budget, [key]: change.budget ?? plan.budget[key] ?? 0 },
  };
}
