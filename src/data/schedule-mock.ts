// ---------------------------------------------------------------------------
// 추가 일정 흐름 mock 데이터. 나중에 백엔드 응답으로 그대로 교체한다.
// 화면은 이 객체들만 읽어서 그린다.
// ---------------------------------------------------------------------------

import type { CategoryKey } from '@/data/mock';

export type CalendarEvent = {
  id: string;
  title: string;
  /** 카드에 보이는 짧은 일시 */
  when: string;
  /** 선택 시 날짜 입력칸에 채울 값 */
  date: string;
};

export const SCHEDULE_CATEGORIES = ['약속 · 행사', '식비', '취미', '쇼핑 · 꾸밈', '기타'] as const;
export type ScheduleCategory = (typeof SCHEDULE_CATEGORIES)[number];

/** 추가 일정 카테고리 → 캘린더/예산 카테고리 키. 대응 키가 없으면 null(이름 그대로 표시) */
export const SCHEDULE_CATEGORY_KEY: Record<ScheduleCategory, CategoryKey | null> = {
  '약속 · 행사': 'social',
  식비: 'food',
  취미: 'hobby',
  '쇼핑 · 꾸밈': 'shopping',
  기타: null,
};

/** [추가 일정] 화면 */
export const MOCK_SCHEDULE_FORM = {
  calendarSource: 'Google 캘린더',
  events: [
    { id: 'e1', title: '동기 송년회', when: '12/22 (화) 19:00 · 강남역', date: '2026. 12. 22 (화)' },
    { id: 'e2', title: '크리스마스 약속', when: '12/25 (금) 13:00', date: '2026. 12. 25 (금)' },
  ] satisfies CalendarEvent[],
  defaultCategory: '약속 · 행사' as ScheduleCategory,
  defaultAmount: 30000,
  /** 와이어프레임 링크로 결과 B에 넘길 예상 금액 */
  overBudgetSampleAmount: 105000,
};

/** [결과 A] 예산 안 */
export const MOCK_RESULT_A = {
  title: '예산 안에서 쓸 수 있어요',
  expectedSpend: 30000,
  categoryRemaining: 80000,
  bar: {
    total: 120000,
    used: 40000,
    thisEvent: 30000,
    left: 50000,
  },
  afterRegister: {
    categoryLabel: '약속 · 행사 남은 예산',
    before: 80000,
    after: 50000,
    monthlySpare: 120000,
    tip: '비슷한 송년회는 지난달 평균 34,000원을 썼어요.',
  },
};

/** [결과 B] 예산 초과 */
export const MOCK_RESULT_B = {
  overAmount: 25000,
  expectedSpend: 105000,
  categoryRemaining: 80000,
  bar: {
    total: 105000,
    remaining: 80000,
    over: 25000,
  },
  impact: {
    goalName: '오사카 여행',
    before: 510000,
    after: 485000,
  },
  options: [
    { id: 'from-food', title: '식비에서 25,000원 옮기기', description: '배달을 주 1회 줄이면 남은 12일 동안 충분히 아낄 수 있어요' },
    { id: 'from-shopping', title: '쇼핑 · 꾸밈에서 25,000원 옮기기', description: '이번 달 쇼핑 · 꾸밈 남은 예산 40,000원' },
    { id: 'lower-budget', title: '이 일정 예산을 80,000원으로 낮추기', description: '1차만 참석하거나 N빵 한도를 정해두기' },
    { id: 'from-spare', title: '여유 금액에서 쓰기', description: '여행 예산이 25,000원 줄어요' },
  ],
};

/** [변경된 계획] 결과 B에서 방안을 고른 뒤 */
export const MOCK_CHANGED_PLAN = {
  changes: [
    { label: '약속 · 행사', before: 120000, after: 145000 },
    { label: '식비', before: 220000, after: 195000 },
  ],
  actionTip: '식비 실천 방안: 배달 주 2회 → 1회',
  /** 첫 줄(이번 일정)은 route params로 채우고, 나머지는 캘린더의 다른 일정 */
  otherEvents: [
    { id: 'e2', date: '12/25', title: '크리스마스 약속', amount: null as number | null },
    { id: 'e3', date: '12/31', title: '가족 외식', amount: null as number | null },
  ],
  monthlySpare: 120000,
  monthlySpareNote: '고정 지출과 카테고리 계획을 빼고 남는 돈이에요',
  goal: {
    name: '오사카 여행',
    dDay: 48,
    target: 600000,
    saved: 390000,
  },
};

/** 결과 화면으로 넘기는 route params */
export type ScheduleResultParams = {
  name: string;
  date: string;
  /** HH:mm. 캘린더에서 가져온 일정만 있고 직접 추가는 '' */
  time?: string;
  category: string;
  amount: string;
};

/** "12/22 (화) 19:00 · 강남역" → "19:00". 없으면 '' */
export const timeOf = (when: string) => when.match(/\d{1,2}:\d{2}/)?.[0] ?? '';

/** 변경된 계획 화면으로 넘기는 route params */
export type ChangedPlanParams = ScheduleResultParams & {
  /** 결과 B에서 고른 방안 id */
  option: string;
};

/** "2026. 12. 22 (화)" → "12/22". 형식이 다르면 입력값 그대로. */
export const toShortDate = (date: string) => {
  const m = date.match(/\d{4}\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  return m ? `${Number(m[1])}/${Number(m[2])}` : date;
};
