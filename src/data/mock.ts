// ---------------------------------------------------------------------------
// Mock 데이터: 나중에 API 응답으로 교체. 화면은 이 객체들만 읽어서 그린다.
// 홈 / 절약 화면이 함께 사용한다.
// ---------------------------------------------------------------------------

export type ExpenseCategory = 'food' | 'subscription' | 'transport';

/** 지출 카테고리 식별자 (홈 · 절약 화면 공통) */
export type CategoryKey =
  | 'food'
  | 'social'
  | 'subscription'
  | 'transport'
  | 'shopping'
  | 'hobby'
  | 'essentials';

export type BudgetCategory = {
  id: string;
  key: CategoryKey;
  /** 홈 화면에 쓰는 전체 이름 */
  name: string;
  /** 절약 화면에 쓰는 짧은 이름 */
  shortName: string;
  spent: number;
  planned: number;
};

const CATEGORIES: BudgetCategory[] = [
  { id: 'c1', key: 'food', name: '식비', shortName: '식비', spent: 182000, planned: 220000 },
  { id: 'c2', key: 'social', name: '약속 · 행사', shortName: '약속 · 행사', spent: 40000, planned: 120000 },
  { id: 'c3', key: 'subscription', name: '구독 (OTT · 강의 · 툴)', shortName: '구독', spent: 35500, planned: 40000 },
  { id: 'c4', key: 'transport', name: '교통', shortName: '교통', spent: 48000, planned: 60000 },
  { id: 'c5', key: 'shopping', name: '쇼핑 · 꾸밈', shortName: '쇼핑 · 꾸밈', spent: 60000, planned: 100000 },
  { id: 'c6', key: 'hobby', name: '취미 · 자기계발', shortName: '취미 · 자기계발', spent: 46500, planned: 90000 },
  { id: 'c7', key: 'essentials', name: '생필품', shortName: '생필품', spent: 0, planned: 100000 },
];

export const MOCK_HOME = {
  month: 12,
  monthlyIncome: 850000,
  spare: 120000,
  goal: {
    maxSavings: 573500,
    title: '오사카 여행',
    daysLeft: 48,
    saved: 390000,
    target: 600000,
  },
  spending: {
    spent: 412000,
    planned: 730000,
    remainingDays: 12,
    dailyAllowance: 26500,
    recent: [
      { id: 'e1', name: '학식', amount: -6500, category: 'food' },
      { id: 'e2', name: '넷플릭스', amount: -13500, category: 'subscription' },
      { id: 'e3', name: '교통비', amount: -1550, category: 'transport' },
    ] as { id: string; name: string; amount: number; category: ExpenseCategory }[],
  },
  plan: {
    subtitle: '지난달 소비를 분석해 만든 계획이에요',
    categories: CATEGORIES,
  },
};

// ---------------------------------------------------------------------------
// 절약 화면 전용
// ---------------------------------------------------------------------------
export type SavingTip = {
  id: string;
  category: CategoryKey;
  title: string;
  amount: number;
  description: string;
};

export type SummarySegmentTone = 'white' | 'blue' | 'orange' | 'gray';

export type MonthComparison = {
  category: CategoryKey;
  lastMonth: number;
  projected: number;
};

export const MOCK_SAVINGS = {
  month: 12,
  remainingDays: 12,
  categories: CATEGORIES,
  summary: {
    goalTitle: '오사카 여행',
    /** 현재 여행 예산. 추천 방안 합계를 더한 값이 "늘어난 예산" */
    travelBudget: 510000,
    /** 검정 카드의 구간 막대 비율 (합계 1) */
    segments: [
      { tone: 'white', ratio: 0.62 },
      { tone: 'blue', ratio: 0.19 },
      { tone: 'orange', ratio: 0.11 },
      { tone: 'gray', ratio: 0.08 },
    ] as { tone: SummarySegmentTone; ratio: number }[],
  },
  tips: [
    { id: 't1', category: 'food', title: '배달 주 2회 → 1회', amount: 24000, description: '지난달 배달 9회, 한 번에 평균 24,000원을 썼어요' },
    { id: 't2', category: 'shopping', title: '장바구니에 3일 담아 두고 사기', amount: 15000, description: '지난달 바로 결제한 충동구매가 3건 있었어요' },
    { id: 't3', category: 'subscription', title: 'OTT 1개 이번 달 일시정지', amount: 9500, description: '최근 30일 동안 2번만 봤어요' },
    { id: 't4', category: 'food', title: '카페 주 4회 → 2회', amount: 8000, description: '공강 시간에 텀블러를 들고 다니면 쉬워요' },
    { id: 't5', category: 'transport', title: '2km 이내는 따릉이 타기', amount: 7000, description: '이번 달 택시 2번, 짧은 거리 버스 12번이었어요' },
  ] as SavingTip[],
  comparison: [
    { category: 'food', lastMonth: 250000, projected: 290000 },
    { category: 'transport', lastMonth: 62000, projected: 68000 },
    { category: 'subscription', lastMonth: 40000, projected: 40000 },
    { category: 'social', lastMonth: 140000, projected: 120000 },
    { category: 'shopping', lastMonth: 120000, projected: 95000 },
  ] as MonthComparison[],
};
