import { financeApi } from './finance';
import { monthlyApi } from './client';
import { homeApi } from './home';
import { planApi } from './plan';
import { expenseApi } from './expense';
import { eventApi } from './event';
import { settlementApi } from './settlement';
import { adjustmentApi } from './adjustment';

export function createApi(origin: string, month: string, local = false) {
  const call = monthlyApi(origin, month, local);
  return {
    ...homeApi(call),
    ...financeApi(call),
    ...planApi(call),
    ...expenseApi(call),
    ...eventApi(call),
    ...settlementApi(call),
    ...adjustmentApi(call),
  };
}
export type MonthApi = ReturnType<typeof createApi>;
