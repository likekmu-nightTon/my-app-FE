import type { Snapshot } from './month-store';
import type { Warning, Option } from '../types/api';
import type { Allocation } from '../types/finance';
import { labels } from '../utils/category';
import { won } from '../utils/format';

export function settlementDelta(option: Option) {
  if (option.code === 'NONE') return 0;
  if (option.savingDelta) return option.savingDelta;
  // 복합 감액은 개별 금액의 최댓값 대신 전체 감액을 표시한다.
  if (option.totalCutAmount) return -option.totalCutAmount;
  return Object.values(option.budgetDelta).reduce((sum, delta) => sum + delta, 0);
}

export function fundingOptions({ home }: Snapshot, warning: Warning): Option[] {
  const options = [...warning.options];
  let capacity = 0;
  for (const { category, remaining } of home.categories) {
    if (category === warning.category || home.plan?.priority[category] !== 'REDUCE' || remaining <= 0) continue;
    capacity += remaining;
    const code = 'CUT_' + category;
    if (options.some((option) => option.code === code)) continue;
    options.push({
      code, label: labels[category] + ' ' + won(remaining) + ' 줄이기',
      budgetDelta: { [category]: -remaining }, savingDelta: 0, expectedDelta: 0,
      totalCutAmount: remaining, availableAfter: warning.available + remaining,
      projectedRateAfter: home.summary?.projectedRate ?? null,
    });
  }
  if (warning.available < 0 && capacity >= -warning.available && warning.excess > -warning.available) {
    options.push({
      code: 'USE_AVAILABLE', label: '여유 금액으로 부족분 충당', savingDelta: 0, expectedDelta: 0,
      totalCutAmount: 0, budgetDelta: {}, availableAfter: warning.available,
      projectedRateAfter: home.summary?.projectedRate ?? null,
    });
  }
  return capacity < warning.excess && capacity + warning.available < 0 && !warning.options.length ? [] : options;
}

// 작은 잔액부터 배정한다. 각 항목의 한도를 지키면서 남은 초과액을 선택한 재원에 나눈다.
export function distribute(w: Warning, options: Option[], useFullCuts: boolean) {
  const spare = options.some((o) => o.code === 'USE_AVAILABLE');
  const cuts = options.filter((o) => o.code !== 'USE_AVAILABLE').sort((a, b) => a.totalCutAmount - b.totalCutAmount);
  let left = w.excess;
  const allocations: Allocation[] = [];
  for (const [i, cut] of cuts.entries()) {
    const count = cuts.length - i;
    const share = Math.ceil(left / (count + (spare ? 1 : 0)));
    const required = spare ? Math.ceil((-w.available - (w.excess - left)) / count) : 0;
    const amount = useFullCuts && !spare ? cut.totalCutAmount : Math.min(cut.totalCutAmount, Math.max(share, required));
    if (amount <= 0) return;
    allocations.push({ optionCode: cut.code, amount });
    left -= amount;
  }
  const totalCut = w.excess - left;
  if (spare) {
    if (left <= 0 || w.available + totalCut < 0) return;
    allocations.push({ optionCode: 'USE_AVAILABLE', amount: left });
  } else if (left > 0) return;
  return { allocations, totalCut, surplus: Math.max(0, -left), after: w.available + totalCut };
}
