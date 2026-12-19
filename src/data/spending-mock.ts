// ---------------------------------------------------------------------------
// 추가 지출 흐름 mock 데이터. 나중에 백엔드 응답으로 그대로 교체한다.
// 카테고리 예산·사용액은 공용 mock(MOCK_HOME.plan.categories)을 쓰고,
// 이 파일에는 지출 화면 전용 데이터만 둔다.
// ---------------------------------------------------------------------------

import type { CategoryKey } from '@/data/mock';

export type SpendingEvent = {
  id: string;
  title: string;
  /** 시트 카드에 보이는 일시 */
  when: string;
  /** 입력 화면 선택칸에 붙이는 짧은 날짜 */
  shortDate: string;
  /** 예상 지출. 없으면 null */
  expected: number | null;
};

/** 시트의 "선택 안 함" 항목 id */
export const NO_EVENT_ID = 'none';

/** [입력] 새 지출 + [시트] 연결할 일정 */
export const MOCK_SPENDING_FORM = {
  today: '2026. 12. 19 (토)',
  defaultAmount: 56000,
  defaultName: '친구 생일 저녁',
  defaultCategory: 'food' as CategoryKey,
  /** 칩 표시 순서 */
  categoryOrder: ['food', 'social', 'transport', 'subscription', 'shopping', 'hobby', 'essentials'] as CategoryKey[],
  calendarSource: 'Google 캘린더 · 12월 일정',
  /** 시트를 처음 열 때 미리 선택할 오늘 일정 */
  todayEventId: 'e1',
  events: [
    { id: 'e1', title: '친구 생일 저녁', when: '12/19 (토) · 오늘', shortDate: '12/19', expected: null },
    { id: 'e2', title: '동기 송년회', when: '12/22 (화) 19:00 · 강남역', shortDate: '12/22', expected: 30000 },
    { id: 'e3', title: '크리스마스 약속', when: '12/25 (금) 13:00', shortDate: '12/25', expected: null },
    { id: 'e4', title: '가족 외식', when: '12/31 (목)', shortDate: '12/31', expected: null },
  ] satisfies SpendingEvent[],
};

/** [초과] 예산 초과 알림 */
export const MOCK_OVER_BUDGET = {
  remainingDays: 12,
  /** 월말 예상 식비 (고정 문구) */
  projectedMonthEnd: 290000,
};

export type CutOption = {
  id: string;
  group: 'same' | 'other';
  title: string;
  description: string;
  amount: number;
};

/** [절감] 절감 방안 선택 */
export const MOCK_CUT_PLAN = {
  remainingDays: 12,
  subtitle: '지난달과 이번 달 소비를 비교해서 줄이기 쉬운 것부터 골랐어요',
  options: [
    { id: 'delivery', group: 'same', title: '배달 주 2회 → 1회', description: '지난달 배달 9회 · 평균 24,000원', amount: 24000 },
    { id: 'cafe', group: 'same', title: '카페 주 4회 → 2회', description: '공강 시간에 텀블러 들고 다니기', amount: 8000 },
    { id: 'ott', group: 'other', title: 'OTT 1개 이번 달 일시정지', description: '최근 30일 동안 2회만 시청했어요', amount: 9500 },
    { id: 'from-shopping', group: 'other', title: '쇼핑 · 꾸밈 예산에서 옮기기', description: '쇼핑 · 꾸밈 남은 예산 40,000원', amount: 18000 },
  ] satisfies CutOption[],
  defaultSelected: ['delivery', 'cafe'],
};

/** [확정] 확정된 계획. TODO: 백엔드 응답으로 교체 */
export const MOCK_CONFIRMED_PLAN = {
  remainingDays: 12,
  changes: [
    { label: '하루 식비 한도', before: '8,500', after: '6,000원' },
    { label: '배달', before: '주 2회', after: '주 1회' },
    { label: '카페', before: '주 4회', after: '주 2회' },
  ],
  notice: '한도를 넘기 전에 알림을 보내 드릴게요',
  spare: { planned: 120000, afterOver: 102000, afterApply: 134000 },
  goal: {
    name: '오사카 여행',
    dDay: 48,
    target: 600000,
    saved: 390000,
    budget: 524000,
    diff: 14000,
    message: '원래 계획보다 오히려 늘었어요. 목표까지 76,000원!',
  },
  leftoverOptions: [
    { id: 'travel', label: '여행 저축에 넣기' },
    { id: 'category', label: '참았던 카테고리에 쓰기' },
  ],
};

/** [입력] → [초과] route params */
export type SpendingParams = {
  amount: string;
  name: string;
  category: CategoryKey;
  date: string;
  /** 연결한 일정 id. 없으면 빈 문자열 */
  eventId: string;
};

/** [초과] → [절감] route params */
export type CutPlanParams = SpendingParams & {
  over: string;
};

/** [절감] → [확정] route params */
export type ConfirmedParams = {
  /** 선택한 방안 id, 콤마로 연결 */
  options: string;
  count: string;
};
