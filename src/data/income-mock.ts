// ---------------------------------------------------------------------------
// 추가 수입 흐름 mock. 숫자는 시안 이미지가 아니라 공용 mock(홈·목표 탭)에서 가져온다.
// ---------------------------------------------------------------------------

import { TODAY } from '@/data/calendar-mock';
import { MOCK_GOALS, MOCK_HOME, type GoalSummary } from '@/data/mock';
import { formatDotDate } from '@/utils/date';
import { ratioOf } from '@/utils/format';

export const INCOME_CATEGORIES = ['알바 · 급여', '용돈', '중고거래', '장학금 · 상금', '캐시백 · 환급', '기타'] as const;
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

/** [추가 수입] 입력 화면. 시연용 기본값 */
export const MOCK_INCOME_FORM = {
  defaultAmount: 150000,
  defaultCategory: '알바 · 급여' as IncomeCategory,
  defaultName: '주말 카페 대타 급여',
  defaultDate: formatDotDate(TODAY),
  /** 이번 달 기존 총수입 / 여유 금액 (홈과 같은 값) */
  monthlyIncome: MOCK_HOME.monthlyIncome,
  spare: MOCK_HOME.spare,
};

/** 연결할 수 있는 진행 중인 저축 목표 (목표 탭과 같은 값) */
export const INCOME_GOALS: GoalSummary[] = MOCK_GOALS.goals;
/** 시트를 처음 열 때 미리 선택할 대표 목표 */
export const MAIN_GOAL_ID = INCOME_GOALS.find((g) => g.isMain)?.id ?? INCOME_GOALS[0].id;

export const findIncomeGoal = (id: string | null | undefined) => INCOME_GOALS.find((g) => g.id === id);

const percentOf = (saved: number, target: number) => Math.min(100, Math.round(ratioOf(saved, target) * 100));

/** 목표에 add 원을 반영했을 때의 달성률 변화 */
export const goalProgress = (goal: GoalSummary, add: number) => {
  const afterSaved = goal.saved + add;
  return {
    before: percentOf(goal.saved, goal.target),
    after: percentOf(afterSaved, goal.target),
    remaining: Math.max(0, goal.target - afterSaved),
    reached: afterSaved >= goal.target,
  };
};

/** [결과] 화면으로 넘기는 route params */
export type IncomeResultParams = {
  /** 숫자만 */
  amount: string;
  category: string;
  name: string;
  /** "2026. 12. 19 (토)" */
  date: string;
  /** 연결한 목표 id. 없으면 '' */
  goalId: string;
};
