import type { MonthEvent } from '../types/api';
import { todayKey } from '../utils/date';

export function eventDots(events: MonthEvent[]) {
  const dots: Record<string, 'past' | 'needed' | 'filled'> = {};
  for (const event of events) {
    const { date, actualAmount } = event;
    if (actualAmount === null) dots[date] = date < todayKey() || event.expectedAmount == null || dots[date] === 'needed' ? 'needed' : 'filled';
    else if (!dots[date]) dots[date] = 'past';
  }
  return dots;
}

export const isPast = (event: { date: string }) => event.date < todayKey();
