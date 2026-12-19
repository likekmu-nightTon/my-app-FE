import { useEffect, useState } from 'react';
import { apiFor, loadMonth, messageFor, type Snapshot } from './month-store';
import type { GoalDetail, GoalSummary } from './mock';
import type { Deposit, GoalView } from '../types/finance';
import { labels } from '../utils/category';
import { won } from '../utils/format';
import { shortDotDate } from '../utils/goal';

export type AppliedTip = { id: string; title: string; amount: number };
export const goalSummary = (g: GoalView): GoalSummary => ({
  id: String(g.goalId), title: g.name, saved: g.savedAmount, target: g.targetAmount,
  isMain: g.primary, daysLeft: g.daysLeft, currentRate: g.currentRate,
});
const sources: Record<Deposit['source'], string> = {
  INCOME: '추가 수입', SPARE: '여유 금액 배분', CUT: '예산 절감', TIP: '절약 방안',
  AUTO: '월말 자동 저축', PLANNED: '월 저축 계획', ADJUSTMENT: '예산 조정 잔액',
};

export function useGoalDetail(snapshot: Snapshot, selected?: GoalView) {
  const { month, home } = snapshot;
  const id = selected?.goalId;
  const key = [month, home.version, id].join('/');
  const [result, set] = useState<{ key: string; goal?: GoalView; history?: Deposit[]; error?: string }>();
  useEffect(() => {
    if (!id) return;
    let active = true;
    const api = apiFor(month);
    void Promise.all([api.goal(id), api.history(id)]).then(([detail, history]) => {
      if (!active) return;
      if (detail.version !== home.version || history.version !== home.version) {
        void loadMonth(month);
        return;
      }
      set({ key, goal: detail.item, history: history.items });
    }).catch((e) => { if (active) set({ key, error: messageFor(e) }); });
    return () => { active = false; };
  }, [key, month, id, home.version, snapshot]);
  const row = result?.key === key ? result : undefined;
  return { goal: row?.goal ?? selected, history: row?.history ?? [], error: row?.error };
}

export function goalDetail(goal: GoalView, history: Deposit[]) {
  const records = history.map((d) => ({
    id: d.source + '-' + d.id,
    title: d.name || [sources[d.source], d.category && d.category in labels ? labels[d.category as keyof typeof labels] : '']
      .filter(Boolean).join(' · '),
    date: shortDotDate(d.date), amount: d.amount,
  }));
  const appliedTips = records.filter((_, i) => ['CUT', 'TIP'].includes(history[i].source));
  const { currentRate, projectedRate, savedAmount, monthlySaving, remainingAmount, targetDate } = goal;
  const detail: GoalDetail = {
    targetDate, dateLabel: targetDate ? shortDotDate(targetDate) + ' 목표' : '기한 없음',
    monthlyPlanned: monthlySaving, footer: monthlySaving ? 'monthlyPlanned' : 'remaining',
    projection: {
      badge: { text: '예상 ' + projectedRate + '%', tone: 'blue' },
      rows: [
        { label: '현재', amount: savedAmount, ratio: currentRate / 100, tone: 'dark' },
        { label: '저축 후', amount: savedAmount + monthlySaving, ratio: projectedRate / 100, tone: 'blue' },
      ],
      note: [{ text: '목표까지 ' + won(Math.max(0, remainingAmount - monthlySaving)) + ' 남아요.' }],
    },
    savingPlan: {
      headline: [{ text: '예상 달성률 ' + projectedRate + '%', tone: 'blue' }],
      rows: [
        { label: '모은 금액', from: savedAmount, to: savedAmount + monthlySaving, toBlue: true },
        { label: '달성률', from: currentRate + '%', to: projectedRate + '%', toBlue: true },
      ],
    }, records,
  };
  return { appliedTips, detail };
}
