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
  events = events.map((e) => (e.id === id ? { ...e, amount, category, categoryLabel: undefined } : e));
  emit();
}

export type NewCalendarEvent = Pick<CalendarEvent, 'title' | 'date' | 'time' | 'category' | 'categoryLabel' | 'amount'>;

let nextId = 1;

/**
 * 다른 화면(추가 일정)에서 일정 등록.
 * 같은 이름·같은 날짜 일정이 있으면 금액과 카테고리만 갱신하고, 없으면 새로 추가한다.
 * 등록한 일정에만 "방금 추가됨" 표시를 남긴다.
 */
export function registerEvent(input: NewCalendarEvent) {
  const existing = events.find((e) => e.title === input.title && e.date === input.date);
  const targetId = existing?.id ?? `added-${nextId++}`;
  const cleared = events.map((e) => (e.justAdded ? { ...e, justAdded: false } : e));
  events = existing
    ? cleared.map((e) =>
        e.id === targetId
          ? { ...e, amount: input.amount, category: input.category, categoryLabel: input.categoryLabel, justAdded: true }
          : e,
      )
    : [...cleared, { ...input, id: targetId, justAdded: true }];
  emit();
}

const emit = () => listeners.forEach((l) => l());

/** 오늘 이전 = 지난 일정 */
export const isPast = (e: CalendarEvent) => e.date < TODAY;
