import type { Category, Version } from '../types/api';
import type { RequestMonth } from './client';

export const adjustmentApi = (call: RequestMonth) => ({
  adjust: (version: number, category: Category, optionCode: string) =>
    call<Version>('/adjustments', { method: 'POST', version, body: { category, optionCode } }),
});
