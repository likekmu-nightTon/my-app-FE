import type { Snapshot } from './month-store';
import type { Category, Option } from '../types/api';
import { labels } from '../utils/category';
import { todayKey, monthInfo } from '../utils/date';
import { won } from '../utils/format';
import type { GoalDetail, SummarySegmentTone } from './mock';

export function remainingDays(month: string) {
  const [y, m] = month.split('-').map(Number);
  const days = monthInfo(y, m).days;
  const today = todayKey();
  return month < today.slice(0, 7) ? 0 : today.startsWith(month) ? days - Number(today.slice(-2)) + 1 : days;
}

export function budgets({ home }: Snapshot) {
  return home.categories.map(({ category: key, spent }) => ({
    key,
    id: key,
    spent,
    planned: home.plan?.budget[key] ?? 0,
    shortName: labels[key],
    name: labels[key],
  }));
}
export type BudgetCategory = ReturnType<typeof budgets>[number];
export type SavingTip = { id: string; category: Category; title: string; amount: number; description: string };
export type MonthComparison = { category: Category; lastMonth: number; projected: number };

export function homeData(snapshot: Snapshot) {
  const { home, items, month, events } = snapshot;
  const { plan, summary } = home;
  const goal = plan?.goal;
  const remaining = remainingDays(month);
  const categories = budgets(snapshot);
  const free = categories.reduce((s, c) => s + Math.max(0, c.planned - c.spent), 0);
  return {
    month: Number(month.slice(-2)),
    monthlyIncome: summary?.incomeTotal ?? 0,
    spare: summary?.available ?? 0,
    goal: {
      title: goal?.name ?? (plan ? '목표를 설정해 보세요' : '이번 달 계획을 세워 보세요'),
      daysLeft: summary?.daysLeft ?? 0,
      saved: goal?.savedAmount ?? 0,
      target: goal?.targetAmount ?? 0,
      current: summary?.currentRate ?? 0,
      projected: summary?.projectedRate ?? 0,
    },
    spending: {
      spent: summary?.actualSpent ?? 0,
      planned: (summary?.budgetTotal ?? 0) + events.reduce((s, e) => s + e.expectedAmount, 0),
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
      subtitle: plan ? '항목별 사용 금액 / 계획 금액' : '눌러서 예시 계획을 불러오거나 직접 입력하세요.',
      categories,
    },
  };
}

export function savingsData(snapshot: Snapshot) {
  const { plan, summary } = snapshot.home;
  const categories = budgets(snapshot);
  // 선택한 감액은 계획 편집 화면에서 확인하고 저장한다. 이미 쓴 금액은 감액하지 않는다.
  const tips: SavingTip[] = categories.flatMap((c) => {
    if (plan?.priority[c.key] !== 'REDUCE' || c.spent >= c.planned) return [];
    const amount = Math.min(c.planned - c.spent, Math.max(10000, plan.last[c.key] - c.planned));
    return [
      {
        id: c.id,
        category: c.key,
        title: c.name + ' 예산 줄이기',
        amount,
        description: '예산 ' + won(c.planned) + ' → ' + won(c.planned - amount) + ' · 현재 ' + won(c.spent) + ' 사용',
      },
    ];
  });
  const tones: SummarySegmentTone[] = ['white', 'blue', 'orange', 'gray'];
  return {
    month: Number(snapshot.month.slice(-2)),
    remainingDays: remainingDays(snapshot.month),
    categories,
    tips,
    comparison: categories.map((c) => ({ category: c.key, lastMonth: plan?.last[c.key] ?? 0, projected: c.spent })),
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

export function goalData(snapshot: Snapshot) {
  const { home, month } = snapshot;
  const goal = home.plan?.goal;
  const { goal: card } = homeData(snapshot);
  const monthlyPlanned = goal?.monthlySaving ?? 0;
  const detail: GoalDetail = {
    targetDate: goal?.targetDate ?? '',
    dateLabel: goal?.targetDate ?? '목표 미설정',
    monthlyPlanned,
    footer: 'monthlyPlanned',
    projection: {
      badge: { text: '예상 ' + card.projected + '%', tone: 'blue' },
      rows: [
        { label: '현재', amount: card.saved, ratio: card.current / 100, tone: 'dark' },
        { label: '저축 후', amount: card.saved + monthlyPlanned, ratio: card.projected / 100, tone: 'blue' },
      ],
      note: [{ text: '목표까지 ' + won(Math.max(0, card.target - card.saved - monthlyPlanned)) + ' 남아요.' }],
    },
    savingPlan: {
      headline: [{ text: '예상 달성률 ' + card.projected + '%', tone: 'blue' }],
      rows: [
        { label: '모은 금액', from: card.saved, to: card.saved + monthlyPlanned, toBlue: true },
        { label: '달성률', from: card.current + '%', to: card.projected + '%', toBlue: true },
      ],
    },
    records: goal ? [{ id: month, title: goal.name, date: month + ' 예정', amount: monthlyPlanned }] : [],
  };
  return {
    defaultId: month,
    chipIds: [month],
    goals: [{ ...card, id: month, isMain: true }],
    details: { [month]: detail },
  };
}

export const optionDescription = (o: Option) =>
  '조정 후 여유 ' +
  won(o.availableAfter) +
  (o.projectedRateAfter === null ? '' : ' · 예상 달성률 ' + o.projectedRateAfter + '%');
