import type { ExpenseInput, ExpenseResult, HistoryItem } from '../types/api';
import type { RequestMonth } from './client';

export const expenseApi = (call: RequestMonth) => ({
  expenses: async () => (await call<{ items: HistoryItem[] }>('/expenses')).items,
  saveExpense: (version: number, body: ExpenseInput, id?: number) =>
    id === undefined
      ? call<ExpenseResult>('/expenses', { method: 'POST', version, body })
      : call<ExpenseResult>('/expenses/' + id, { method: 'PUT', version, body }),
  deleteExpense: (version: number, id: number) => call<ExpenseResult>('/expenses/' + id, { method: 'DELETE', version }),
});
