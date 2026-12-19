import type { Change, EventPreview, EventResult, MonthEvent } from '../types/api';
import type { RequestMonth } from './client';

export const eventApi = (call: RequestMonth) => ({
  events: async () => (await call<{ items: MonthEvent[] }>('/events')).items,
  previewEvent: (version: number, body: Change) =>
    call<EventPreview>('/events/preview', { method: 'POST', version, body }),
  saveEvent(version: number, change: Change, optionCode = 'NONE') {
    if (change.action === 'DELETE') {
      return call<EventResult>('/events/' + change.eventId, { method: 'DELETE', version });
    }
    const { title, date, expectedAmount, category, startTime, googleEventId } = change;
    const body = { title, date, expectedAmount, category, startTime, googleEventId, optionCode };
    return change.action === 'CREATE'
      ? call<EventResult>('/events', { method: 'POST', version, body })
      : call<EventResult>('/events/' + change.eventId, { method: 'PUT', version, body });
  },
});
