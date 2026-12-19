// ---------------------------------------------------------------------------
// 캘린더 탭 mock 데이터. 나중에 Google 캘린더 / 백엔드 응답으로 교체한다.
// 카테고리 예산·사용액은 공용 mock(MOCK_HOME.plan.categories)을 쓴다.
// ---------------------------------------------------------------------------

import type { CategoryKey } from '@/data/mock';

/** 오늘 날짜 (기기 날짜 대신 고정값) */
export const TODAY = '2026-12-19';

export type CalendarEvent = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** HH:mm. 시간 없는 일정(직접 추가)은 '' */
  time: string;
  category: CategoryKey;
  /** 카테고리 키에 없는 이름(예: '기타')을 그대로 보여줄 때 */
  categoryLabel?: string;
  /** 예상 지출(지난 일정은 실제 쓴 금액). 미입력이면 null */
  amount: number | null;
  /** 시간 옆에 파란 "방금 추가됨" 표시 */
  justAdded?: boolean;
};

export const MOCK_CALENDAR = {
  syncLabel: 'Google 캘린더 연동 · 방금 동기화',
  /** 금액 시트의 카테고리 칩 순서 */
  sheetCategories: ['social', 'food', 'hobby', 'shopping'] as CategoryKey[],
  /** 시트 빠른 입력 버튼 */
  quickAdds: [
    { label: '+1만', amount: 10000 },
    { label: '+3만', amount: 30000 },
    { label: '+5만', amount: 50000 },
  ],
  events: [
    // 지난 일정
    { id: 'p1', date: '2026-12-05', title: '팀플 뒤풀이', time: '18:00', category: 'food', amount: 18000 },
    { id: 'p2', date: '2026-12-12', title: '고등학교 친구 모임', time: '17:00', category: 'social', amount: 25000 },
    // 다가오는 일정
    { id: 'u1', date: '2026-12-20', title: '창업 동아리 회의', time: '14:00', category: 'social', amount: null },
    { id: 'u2', date: '2026-12-22', title: '동기 송년회', time: '19:00', category: 'social', amount: 30000, justAdded: true },
    { id: 'u3', date: '2026-12-25', title: '크리스마스 약속', time: '13:00', category: 'social', amount: null },
    { id: 'u4', date: '2026-12-27', title: '전시회', time: '15:00', category: 'hobby', amount: null },
    { id: 'u5', date: '2026-12-31', title: '가족 외식', time: '18:30', category: 'food', amount: 20000 },
  ] satisfies CalendarEvent[] as CalendarEvent[],
};
