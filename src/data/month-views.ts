import type { Snapshot } from './month-store';
import type { Category, EventPreview, Option } from '../types/api';
import { labels } from '../utils/category';
import { todayKey, monthInfo } from '../utils/date';
import { won } from '../utils/format';
import type { SummarySegmentTone } from './mock';
import { planTotals } from './plan-store';

export function remainingDays(month: string) {
  const [y, m] = month.split('-').map(Number);
  const days = monthInfo(y, m).days;
  const today = todayKey();
  return month < today.slice(0, 7) ? 0 : today.startsWith(month) ? days - Number(today.slice(-2)) + 1 : days;
}

export function budgets({ home }: Snapshot) {
  return home.categories.map(({ category: key, spent, remaining, reserved = 0 }) => {
    // 서버의 remaining에는 미정산 예약액이 이미 차감되어 있다.
    const used = spent + reserved;
    const planned = used + remaining;
    return {
      key, id: key, spent, remaining, reserved, used, planned,
      ratio: planned > 0 ? used / planned : used > 0 ? 1 : 0,
      shortName: labels[key],
      name: labels[key],
    };
  });
}

export function eventShortfalls(preview: EventPreview) {
  const impact = preview.categoryImpact;
  return {
    monthly: impact?.monthlyShortfall ?? preview.shortfall,
    category: impact?.categoryShortfall ?? 0,
  };
}
export type BudgetCategory = ReturnType<typeof budgets>[number];
export type SavingTip = { id: string; category: Category; title: string; amount: number; description: string };
export type MonthComparison = { category: Category; lastMonth: number; projected: number };

export function homeData(snapshot: Snapshot) {
  const { home, items, month } = snapshot;
  const { plan, summary } = home;
  const goal = plan?.goal;
  const amounts = plan && planTotals(plan, snapshot);
  const remaining = remainingDays(month);
  const categories = budgets(snapshot);
  const free = categories.reduce((s, c) => s + Math.max(0, c.remaining), 0);
  return {
    month: Number(month.slice(-2)),
    monthlyIncome: summary?.incomeTotal ?? 0,
    spare: summary?.available ?? 0,
    goal: {
      id: snapshot.finance.goals.find((g) => g.primary)?.goalId,
      title: goal?.name ?? (plan ? '목표를 설정해 보세요' : '이번 달 계획을 세워 보세요'),
      daysLeft: summary?.daysLeft ?? null,
      saved: goal?.savedAmount ?? 0,
      target: goal?.targetAmount ?? 0,
      current: summary?.currentRate ?? 0,
      projected: summary?.projectedRate ?? 0,
    },
    spending: {
      spent: summary?.actualSpent ?? 0,
      planned: amounts ? amounts.budget + amounts.events + amounts.fixed : 0,
      caption: !plan
        ? '지출 계획을 눌러 월 수입과 예산을 설정하세요.'
        : home.warnings.length
          ? '예산 초과 ' + home.warnings.length + '건 · 내역에서 조정안을 확인하세요.'
          : remaining
            ? '남은 ' + remaining + '일 동안 하루 생활비 ' + won(Math.floor(free / remaining))
            : '이번 달 지출을 모두 확인하세요.',
      recent: items
        .slice(0, 3)
        .map((it) => ({
          id: it.kind + it.id,
          category: it.category ?? ('EVENT' as const),
          name: it.memo || (it.category ? labels[it.category] : '일정 정산'),
          amount: it.amount,
        })),
    },
    plan: {
      subtitle: !plan ? '눌러서 예시 계획을 불러오거나 직접 입력하세요.'
        : categories.some((c) => c.reserved) ? '항목별 사용·예약 금액 / 계획 금액' : '항목별 사용 금액 / 계획 금액',
      categories,
    },
  };
}

export function savingsData(snapshot: Snapshot) {
  const { summary } = snapshot.home;
  const categories = budgets(snapshot);
  const tips: SavingTip[] = snapshot.finance.tips.map(({ tipId, category, title, amount, maxAmount }) => ({
    id: tipId, category, title, amount, description: labels[category] + ' · 남은 예산 ' + won(maxAmount) + ' 중 ' + won(amount) + ' 절약',
  }));
  const tones: SummarySegmentTone[] = ['white', 'blue', 'orange', 'gray'];
  return {
    month: Number(snapshot.month.slice(-2)),
    remainingDays: remainingDays(snapshot.month),
    categories,
    tips,
    comparison: snapshot.comparison,
    summary: {
      goalTitle: '여유 금액',
      travelBudget: summary?.available ?? 0,
      segments: tips.map((tip, i) => ({
        tone: tones[i % tones.length],
        ratio: tip.amount / Math.max(1, summary?.budgetTotal ?? 0),
      })),
    },
  };
}

export const optionDescription = (o: Option) =>
  '조정 후 여유 ' +
  won(o.availableAfter) +
  (o.projectedRateAfter === null ? '' : ' · 예상 달성률 ' + o.projectedRateAfter + '%');
