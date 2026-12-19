import type { Amounts, DraftInput, Plan, Version } from '../types/api';
import type { RequestMonth } from './client';

export const planApi = (call: RequestMonth) => ({
  sample: () => call<Plan>('/sample'),
  draft: ({ last, priority }: DraftInput) =>
    call<{ budget: Amounts; lastTotal: number; budgetTotal: number }>('/plan/preview', {
      method: 'POST',
      body: { last, priority },
    }),
  savePlan: (version: number, body: Plan) => call<Version>('/plan', { method: 'PUT', version, body }),
});
