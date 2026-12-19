// ---------------------------------------------------------------------------
// Mock 데이터: 나중에 API 응답으로 교체. 화면은 이 객체들만 읽어서 그린다.
// 홈 / 절약 / 목표 화면이 함께 사용한다.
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
    /** 목표 탭의 목표 id */
    id: 'osaka' as GoalId,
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

// ---------------------------------------------------------------------------
// 목표 화면 전용
// ---------------------------------------------------------------------------
/** 상세 데이터가 있는(상단 칩에 나오는) 기본 목표. 목표 목록 상태는 goal-store.ts */
export type GoalId = 'osaka' | 'laptop';

/** 목표 목록에 쓰는 요약 정보 ("다른 목표" 카드 등) */
export type GoalSummary = {
  currentRate?: number;
  /** 서버에서 발급한 목표 ID의 문자열 */
  id: string;
  title: string;
  /** 기한이 없으면 null → "기한 없음" */
  daysLeft: number | null;
  saved: number;
  target: number;
  /** 대표 목표 여부 (진행 막대를 파란색으로) */
  isMain: boolean;
};

/** 일부만 굵게/파랗게 보여 주는 문장 조각 */
export type RichText = { text: string; tone?: 'strong' | 'blue' }[];

export type GoalDetail = {
  /** "대표 목표 · 2027.2.5 출발" 의 뒷부분 */
  dateLabel: string;
  /** 목표 날짜 YYYY-MM-DD ("달성 계획" 카드의 매달 모을 금액 계산용) */
  targetDate: string | null;
  /** 이번 달 예정 적립액 (링 차트 파란 구간) */
  monthlyPlanned: number;
  /** 검정 카드 맨 아래 문구: 이번 달 예정 적립액 / 남은 금액 */
  footer: 'monthlyPlanned' | 'remaining';
  projection: {
    badge: { text: string; tone: 'green' | 'blue' };
    rows: { label: string; amount: number; ratio: number; tone: 'dark' | 'blue' }[];
    note: RichText;
  };
  savingPlan: {
    headline: RichText;
    rows: { label: string; from: string | number; to: string | number; toBlue?: boolean }[];
  };
  records: { id: string; title: string; date: string; amount: number }[];
};

const GOAL_SUMMARIES: GoalSummary[] = [
  // 오사카 여행 값은 홈 화면과 같은 값을 쓴다
  {
    id: 'osaka',
    title: MOCK_HOME.goal.title,
    daysLeft: MOCK_HOME.goal.daysLeft,
    saved: MOCK_HOME.goal.saved,
    target: MOCK_HOME.goal.target,
    isMain: true,
  },
  { id: 'laptop', title: '노트북 교체', daysLeft: 180, saved: 264000, target: 1200000, isMain: false },
  { id: 'emergency', title: '비상금', daysLeft: null, saved: 150000, target: 300000, isMain: false },
];

const GOAL_DETAILS: Record<GoalId, GoalDetail> = {
  osaka: {
    dateLabel: '2027.2.5 출발',
    targetDate: '2027-02-05',
    monthlyPlanned: MOCK_HOME.spare,
    footer: 'monthlyPlanned',
    projection: {
      badge: { text: '출발 전 달성 가능', tone: 'green' },
      rows: [
        { label: '지금', amount: 390000, ratio: 0.55, tone: 'dark' },
        { label: '12월', amount: 510000, ratio: 0.72, tone: 'blue' },
        { label: '1월', amount: 630000, ratio: 0.88, tone: 'blue' },
      ],
      note: [
        { text: '매달 여유 금액만 모아도 ' },
        { text: '1월 말 630,000원', tone: 'strong' },
        { text: '으로 목표를 넘겨요' },
      ],
    },
    savingPlan: {
      headline: [{ text: '목표를 ' }, { text: '19일 빨리', tone: 'blue' }, { text: ' 채울 수 있어요' }],
      rows: [
        { label: '달성 예상일', from: '1월 31일', to: '1월 12일' },
        { label: '출발 때 여행 예산', from: 630000, to: 693500, toBlue: true },
      ],
    },
    records: [
      { id: 'r1', title: '11월 여유 금액 저축', date: '12월 1일', amount: 90000 },
      { id: 'r2', title: '장학금 일부 저축', date: '11월 15일', amount: 100000 },
      { id: 'r3', title: '10월 여유 금액 저축', date: '11월 1일', amount: 200000 },
    ],
  },
  laptop: {
    dateLabel: '2027.6.17 목표',
    targetDate: '2027-06-17',
    monthlyPlanned: 156000,
    footer: 'remaining',
    projection: {
      badge: { text: '월 156,000원씩', tone: 'blue' },
      rows: [
        { label: '지금', amount: 264000, ratio: 0.22, tone: 'dark' },
        { label: '3월', amount: 624000, ratio: 0.52, tone: 'blue' },
        { label: '6월', amount: 1200000, ratio: 1, tone: 'blue' },
      ],
      note: [
        { text: '오사카 여행 목표 달성 후 매달 여유 금액을 모으면 ' },
        { text: '6월 중순', tone: 'strong' },
        { text: '에 목표를 채워요' },
      ],
    },
    savingPlan: {
      headline: [{ text: '노트북을 ' }, { text: '한 달 빨리', tone: 'blue' }, { text: ' 바꿀 수 있어요' }],
      rows: [
        { label: '달성 예상일', from: '6월 17일', to: '5월 18일' },
        { label: '월 추가 적립 가능액', from: 156000, to: 219500, toBlue: true },
      ],
    },
    records: [
      { id: 'r4', title: '알바 보너스 저축', date: '12월 5일', amount: 164000 },
      { id: 'r5', title: '초기 적립금', date: '11월 10일', amount: 100000 },
    ],
  },
};

export const MOCK_GOALS = {
  /** 상단 칩 순서 */
  chipIds: ['osaka', 'laptop'] as GoalId[],
  defaultId: 'osaka' as GoalId,
  goals: GOAL_SUMMARIES,
  details: GOAL_DETAILS,
};

// ---------------------------------------------------------------------------
// 내역 화면 전용
// ---------------------------------------------------------------------------
/** 내역 항목 종류: 지출 카테고리 또는 수입 */
export type RecordCategory = CategoryKey | 'income';

export type RecordItem = {
  id: string;
  /** 'YYYY-MM-DD' */
  date: string;
  title: string;
  category: RecordCategory;
  /** 수입은 +, 지출은 - */
  amount: number;
};

export type RecordMonth = {
  /** 월 합계 (목록은 일부만 보여 주므로 목록 합계와 다를 수 있다) */
  income: number;
  expense: number;
  items: RecordItem[];
};

export const MOCK_RECORDS = {
  defaultYear: 2026,
  defaultMonth: MOCK_HOME.month,
  /** key: 'YYYY-MM'. 없는 달은 빈 달로 보여 준다. */
  months: {
    '2026-12': {
      // 홈 화면과 같은 월 합계
      income: MOCK_HOME.monthlyIncome,
      expense: MOCK_HOME.spending.spent,
      items: [
        { id: 'h1', date: '2026-12-19', title: '친구 생일 저녁', category: 'social', amount: -56000 },
        { id: 'h2', date: '2026-12-19', title: '편의점', category: 'food', amount: -4200 },
        { id: 'h3', date: '2026-12-18', title: '학식', category: 'food', amount: -6500 },
        { id: 'h4', date: '2026-12-18', title: '12월 알바비', category: 'income', amount: 450000 },
        { id: 'h5', date: '2026-12-17', title: '넷플릭스', category: 'subscription', amount: -13500 },
        { id: 'h6', date: '2026-12-17', title: '올리브영', category: 'shopping', amount: -23000 },
        { id: 'h7', date: '2026-12-16', title: '지하철', category: 'transport', amount: -1550 },
        { id: 'h8', date: '2026-12-16', title: '헬스장 PT', category: 'hobby', amount: -46500 },
        { id: 'h9', date: '2026-12-15', title: '장학금', category: 'income', amount: 100000 },
      ],
    },
  } as Record<string, RecordMonth>,
  /** 카테고리 표시 이름 */
  categoryLabels: {
    ...(Object.fromEntries(CATEGORIES.map((c) => [c.key, c.shortName])) as Record<CategoryKey, string>),
    income: '수입',
  } as Record<RecordCategory, string>,
};
