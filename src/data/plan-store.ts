// ---------------------------------------------------------------------------
// 지출 계획 흐름 상태. [계획]과 [고정 추가]가 같은 draft를 공유한다.
// saved: 저장된 계획 / draft: 수정 중인 계획. API 연결 시 이 파일만 교체.
// ---------------------------------------------------------------------------

import { useSyncExternalStore } from 'react';

import type { CategoryKey } from '@/data/mock';
import { MOCK_PLAN, type FixedCycle, type FixedExpense, type PlanState } from '@/data/plan-mock';

type Store = { saved: PlanState; draft: PlanState };

let store: Store = { saved: MOCK_PLAN.initial, draft: MOCK_PLAN.initial };
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => store;

const setStore = (next: Store) => {
  store = next;
  listeners.forEach((l) => l());
};
const updateDraft = (fn: (d: PlanState) => PlanState) => setStore({ ...store, draft: fn(store.draft) });

export function usePlanStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** 값 비교로 draft가 saved와 다른지 판단 (바꿨다가 되돌리면 false) */
export const isDirty = (s: Store) => JSON.stringify(s.draft) !== JSON.stringify(s.saved);

export function setVariableAmount(key: CategoryKey, amount: number) {
  updateDraft((d) => ({
    ...d,
    variable: d.variable.map((v) => (v.key === key ? { ...v, amount: Math.max(0, amount) } : v)),
  }));
}

export function setAutoSave(autoSave: boolean) {
  updateDraft((d) => ({ ...d, autoSave }));
}

export function addFixed(item: FixedExpense) {
  updateDraft((d) => ({ ...d, fixed: [...d.fixed, item] }));
}

export function saveDraft() {
  setStore({ ...store, saved: store.draft });
}

/** 저장하지 않은 수정 내용 버리기 ([계획] 화면을 떠날 때) */
export function resetDraft() {
  setStore({ ...store, draft: store.saved });
}

// ---------------------------------------------------------------------------
// 계산
// ---------------------------------------------------------------------------
/** 월 환산: 매달 = 금액, 매년 = 금액 ÷ 12(내림), 매주 = 금액 × 4 */
export const monthlyOf = (amount: number, cycle: FixedCycle) =>
  cycle === 'yearly' ? Math.floor(amount / 12) : cycle === 'weekly' ? amount * 4 : amount;

export function planTotals(p: PlanState) {
  const fixed = p.fixed.reduce((s, f) => s + monthlyOf(f.amount, f.cycle), 0);
  const variable = p.variable.reduce((s, v) => s + v.amount, 0);
  const spare = MOCK_PLAN.income - fixed - variable;
  return { income: MOCK_PLAN.income, fixed, variable, spare, goalBudget: MOCK_PLAN.goalSaved + spare };
}
