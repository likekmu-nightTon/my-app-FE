// ---------------------------------------------------------------------------
// 지출 계획 흐름 mock 데이터. 나중에 백엔드 응답으로 그대로 교체한다.
// 월 수입 · 카테고리 이름 · 오사카 모은 돈은 공용 mock(MOCK_HOME)에서 읽는다.
// ---------------------------------------------------------------------------

import { MOCK_HOME, type CategoryKey } from '@/data/mock';

export type FixedCycle = 'yearly' | 'monthly' | 'weekly';

export type FixedCategory = 'telecom' | 'subscription' | 'transport' | 'housing' | 'insurance' | 'school' | 'etc';

export type FixedExpense = {
  id: string;
  name: string;
  category: FixedCategory;
  /** 원래 금액 (주기 1회 기준) */
  amount: number;
  cycle: FixedCycle;
  /** 목록에 보이는 회색 설명 ("매달 25일" 등) */
  description: string;
};

export type VariableBudget = { key: CategoryKey; amount: number };

/** saved / draft 가 같은 모양을 쓴다 */
export type PlanState = {
  variable: VariableBudget[];
  fixed: FixedExpense[];
  autoSave: boolean;
};

/** 변동 지출 항목의 고정 정보 (이름 · 지난달 지출 · 추천 금액) */
export type VariableMeta = { key: CategoryKey; name: string; lastMonth: number; recommended: number };

const nameOf = (key: CategoryKey) => MOCK_HOME.plan.categories.find((c) => c.key === key)?.shortName ?? key;

const VARIABLE_ROWS: { key: CategoryKey; planned: number; lastMonth: number; recommended: number }[] = [
  { key: 'food', planned: 220000, lastMonth: 250000, recommended: 230000 },
  { key: 'social', planned: 120000, lastMonth: 140000, recommended: 120000 },
  { key: 'shopping', planned: 100000, lastMonth: 120000, recommended: 80000 },
  { key: 'hobby', planned: 90000, lastMonth: 90000, recommended: 60000 },
  { key: 'essentials', planned: 100000, lastMonth: 80000, recommended: 50000 },
];
const VARIABLE = VARIABLE_ROWS.map((v) => ({ ...v, name: nameOf(v.key) }));

export const MOCK_PLAN = {
  month: MOCK_HOME.month,
  income: MOCK_HOME.monthlyIncome,
  goalTitle: MOCK_HOME.goal.title,
  /** 오사카 여행 모은 돈. 여행 예산 = 모은 돈 + 여유 금액 */
  goalSaved: MOCK_HOME.goal.saved,
  /** 변동 지출 막대에서 100%로 보는 금액 */
  barMax: 300000,
  /** − / + 단위 */
  step: 10000,
  variableMeta: VARIABLE.map(({ key, name, lastMonth, recommended }): VariableMeta => ({
    key,
    name,
    lastMonth,
    recommended,
  })),
  fixedCategories: [
    { key: 'telecom', label: '통신' },
    { key: 'subscription', label: '구독' },
    { key: 'transport', label: '교통' },
    { key: 'housing', label: '주거 · 관리비' },
    { key: 'insurance', label: '보험' },
    { key: 'school', label: '학비 · 교재' },
    { key: 'etc', label: '기타' },
  ] as { key: FixedCategory; label: string }[],
  initial: {
    variable: VARIABLE.map((v) => ({ key: v.key, amount: v.planned })),
    fixed: [
      {
        id: 'f1',
        name: '교통 (정기권)',
        category: 'transport',
        amount: 60000,
        cycle: 'monthly',
        description: '매달 1일 · 자동 충전',
      },
      {
        id: 'f2',
        name: '구독 (넷플릭스 · 유튜브 · 노션)',
        category: 'subscription',
        amount: 40000,
        cycle: 'monthly',
        description: '매달 자동 결제',
      },
    ],
    autoSave: true,
  } as PlanState,
  /** [고정 추가] 시연용 기본값 */
  addFixedDefaults: {
    name: '휴대폰 요금',
    category: 'telecom' as FixedCategory,
    amount: 33000,
    cycle: 'monthly' as FixedCycle,
    /** 매달: 일(1~31) / 매주: 0=월 ~ 6=일 / 매년: 월(1~12) */
    payday: 25,
  },
};
