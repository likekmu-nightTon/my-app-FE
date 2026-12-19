import type { Plan } from '../types/api';
import type { Snapshot } from './month-store';

// 아직 저장하지 않은 편집 화면에서만 사용한다. 저장 뒤에는 홈 응답을 다시 읽는다.
export function planTotals(plan: Plan, snapshot: Snapshot) {
  const income = Object.values(plan.income).reduce((sum, n) => sum + n, 0);
  const budget = Object.values(plan.budget).reduce((sum, n) => sum + n, 0);
  const over = snapshot.home.categories.reduce(
    (sum, row) => sum + Math.max(0, row.spent - plan.budget[row.category]),
    0
  );
  const events = snapshot.home.summary?.eventCost ?? 0;
  const saving = plan.goal?.monthlySaving ?? 0;
  return { income, budget, over, events, saving, spare: income - budget - over - events - saving };
}
