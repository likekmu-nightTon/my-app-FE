import type { Category, Plan } from '../types/api';
import type { Finance, Fixed } from '../types/finance';
import { shifted } from '../utils/date';
import type { Snapshot } from './month-store';

// 새 달에만 직전 계획을 읽는다. 공백 월을 건너뛰는 조회는 backend#60에서 제공할 예정이다.
export async function previousFixed(month: string, read: (month: string) => Promise<Finance>) {
  const prev = shifted(month, -1);
  if (prev === month) return [];
  const finance = await read(prev);
  return finance.totals ? finance.fixedExpenses : [];
}

export function planTotals(plan: Plan, { finance, home, events }: Snapshot, fixed = finance.fixedExpenses) {
  const totals = finance.totals;
  const income = Object.values(plan.income).reduce((sum, n) => sum + n, totals?.additionalIncome ?? 0);
  const saving = (plan.goal?.monthlySaving ?? 0) + (totals?.otherMonthlySaving ?? 0) + (totals?.deposited ?? 0);
  const included: Partial<Record<Category, number>> = {};
  let fixedCost = 0;
  for (const item of fixed) {
    fixedCost += item.monthlyAmount;
    if (item.includedInBudget) {
      const key = item.category === 'TRANSPORT' ? 'TRANSIT' : 'SUBSCRIPTION';
      included[key] = (included[key] ?? 0) + item.monthlyAmount;
    }
  }
  // 열린 편집 화면에서 항목을 추가해도 해당 일정 비용은 한 번만 반영한다.
  const used: Partial<Record<Category, number>> = {};
  for (const c of home.categories) used[c.category] = c.spent + (c.reserved ?? 0);
  let eventCost = 0;
  for (const event of events) {
    const key = event.category;
    const cost = event.actualAmount ?? event.expectedAmount ?? 0;
    if (!key || key === 'OTHER' || plan.budget[key] === undefined) eventCost += cost;
    else if (home.plan?.budget[key] === undefined) used[key] = (used[key] ?? 0) + cost;
  }
  let budget = 0;
  let over = 0;
  for (const key of Object.keys(plan.budget) as Category[]) {
    const variable = Math.max(0, (plan.budget[key] ?? 0) - (included[key] ?? 0));
    budget += variable;
    over += Math.max(0, (used[key] ?? 0) - variable);
  }
  return { income, budget, over, fixed: fixedCost, events: eventCost, saving,
    spare: income - budget - over - fixedCost - eventCost - saving };
}

export function previewFixed(base: Snapshot, draft: Fixed) {
  const fixed = base.finance.fixedExpenses.filter((row) => row.fixedId !== draft.fixedId);
  return planTotals(base.home.plan!, base, [...fixed, draft]);
}
