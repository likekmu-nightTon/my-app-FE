import type { Adjustment, Allocation, Leftover } from '../types/finance';
import type { Category, Version } from '../types/api';
import type { RequestMonth } from './client';

export const adjustmentApi = (call: RequestMonth) => ({
  adjust: (version: number, category: Category, optionCode: string) =>
    call<Version>('/adjustments', { method: 'POST', version, body: { category, optionCode } }),
  split: (version: number, category: Category, allocations: Allocation[], leftover?: Leftover) =>
    call<Adjustment>('/adjustments', { method: 'POST', version, body: { category, allocations, leftover } }),
});
