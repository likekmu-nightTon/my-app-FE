// ---------------------------------------------------------------------------
// 목표 목록 상태. 목표 탭과 [새 목표]가 함께 쓴다.
// 모듈 변수에 두어 화면이 다시 마운트돼도 앱을 끄기 전까지 추가한 목표가 유지된다.
// API 연결 시 이 파일만 교체.
// ---------------------------------------------------------------------------

import { useSyncExternalStore } from 'react';

import { TODAY } from '@/data/calendar-mock';
import type { GoalCategory, GoalCutOption } from '@/data/goal-mock';
import { MOCK_GOALS, MOCK_HOME, type GoalDetail, type GoalSummary } from '@/data/mock';
import { newGoalNumbers } from '@/utils/goal';

/** [새 목표]에서 추가한 목표의 계획 */
export type NewGoalPlan = {
  category: GoalCategory;
  /** YYYY-MM-DD. 선택 안 하면 null */
  targetDate: string | null;
  /** 여유 금액에서 쓸 금액 */
  fromSpare: number;
  /** 선택한 절감 방안 (목록 순서) */
  cuts: GoalCutOption[];
  /** 추가한 날 YYYY-MM-DD */
  createdAt: string;
};

export type GoalEntry = {
  summary: GoalSummary;
  /** 목표 탭 상단 칩에 표시 (비상금은 표시하지 않음) */
  showChip: boolean;
  /** preset: 기존 mock 화면 데이터 / new: 새로 추가한 목표 */
  detail: { kind: 'preset'; data: GoalDetail } | { kind: 'new'; plan: NewGoalPlan } | null;
};

type State = { goals: GoalEntry[]; defaultId: string };

const chipIds: readonly string[] = MOCK_GOALS.chipIds;

let state: State = {
  defaultId: MOCK_GOALS.defaultId,
  goals: MOCK_GOALS.goals.map((summary) => {
    const preset = (MOCK_GOALS.details as Record<string, GoalDetail | undefined>)[summary.id];
    return {
      summary,
      showChip: chipIds.includes(summary.id),
      detail: preset ? { kind: 'preset', data: preset } : null,
    };
  }),
};

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => state;

export function useGoals() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export type NewGoalInput = {
  title: string;
  category: GoalCategory;
  target: number;
  targetDate: string | null;
  fromSpare: number;
  cuts: GoalCutOption[];
};

let nextId = 1;

/** 새 목표를 목록 끝에 추가하고 id를 돌려준다 */
export function addGoal(input: NewGoalInput): string {
  const id = `new-${nextId++}`;
  const nums = newGoalNumbers({
    target: input.target,
    fromSpare: input.fromSpare,
    cutTotal: input.cuts.reduce((s, c) => s + c.amount, 0),
    targetDate: input.targetDate,
    today: TODAY,
    spare: MOCK_HOME.spare,
  });
  const entry: GoalEntry = {
    summary: {
      id,
      title: input.title,
      daysLeft: nums.dDay,
      saved: nums.contribute,
      target: input.target,
      isMain: false,
    },
    showChip: true,
    detail: {
      kind: 'new',
      plan: {
        category: input.category,
        targetDate: input.targetDate,
        fromSpare: input.fromSpare,
        cuts: input.cuts,
        createdAt: TODAY,
      },
    },
  };
  // TODO: 여유 금액 차감 반영 (홈 · 지출 계획 화면의 남은 여유 금액에 nums.spareLeft 반영)
  state = { ...state, goals: [...state.goals, entry] };
  listeners.forEach((l) => l());
  return id;
}
