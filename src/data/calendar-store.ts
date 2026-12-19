// ---------------------------------------------------------------------------
// 캘린더 일정 상태. 모듈 변수에 두어 탭을 옮겨도(화면이 다시 마운트돼도)
// 앱을 끄기 전까지 입력한 예상 금액이 유지된다. API 연결 시 이 파일만 교체.
// ---------------------------------------------------------------------------

import { useSyncExternalStore } from 'react';

import { MOCK_CALENDAR, TODAY, type CalendarEvent } from '@/data/calendar-mock';
import type { CategoryKey } from '@/data/mock';

let events: CalendarEvent[] = MOCK_CALENDAR.events;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => events;

export function useCalendarEvents() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** 예상 지출 저장: 금액과 카테고리를 함께 바꾼다 */
export function saveEstimate(id: string, amount: number, category: CategoryKey) {
  events = events.map((e) => (e.id === id ? { ...e, amount, category } : e));
  listeners.forEach((l) => l());
}

/** 오늘 이전 = 지난 일정 */
export const isPast = (e: CalendarEvent) => e.date < TODAY;
