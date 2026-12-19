import { useSyncExternalStore } from 'react';
import type { Change, EventPreview } from '../types/api';
import type { Snapshot } from './month-store';

// 미확정 선택지와 사용자 입력을 URL에 노출하지 않는다.
type Review = { base: Snapshot; change: Change; preview: EventPreview; category: string; code?: string };
let review: Review | null = null;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function setReview(value: Review | null) {
  review = value;
  listeners.forEach((fn) => fn());
}
const snapshot = () => review;
export function useReview() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
