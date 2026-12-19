import type {
  Automatic, CalendarPage, Comparison, Cut, Deposit, Detail, ExtraIncome, Finance, Fixed, FixedInput,
  Funding, GoalInput, GoalView, IncomeInput, Ledger, List, Saved, Tip,
} from '../types/finance';
import type { RequestMonth } from './client';

export function financeApi(call: RequestMonth) {
  const write = (path: string, version: number, method: 'POST' | 'PUT' | 'DELETE', body?: unknown) =>
    call<Saved>(path, { version, method, body });
  return {
    finance: () => call<Finance>('/finance'),
    records: (filter: 'ALL' | 'INCOME' | 'EXPENSE' = 'ALL') => call<Ledger>('/records?filter=' + filter),
    incomes: () => call<List<ExtraIncome>>('/incomes'),
    saveIncome: (v: number, input: IncomeInput, id?: number) =>
      id === undefined ? write('/incomes', v, 'POST', input) : write('/incomes/' + id, v, 'PUT', input),
    deleteIncome: (v: number, id: number) => write('/incomes/' + id, v, 'DELETE'),
    fixedExpenses: () => call<List<Fixed>>('/fixed-expenses'),
    saveFixed: (v: number, input: FixedInput, id?: number) =>
      id === undefined ? write('/fixed-expenses', v, 'POST', input) : write('/fixed-expenses/' + id, v, 'PUT', input),
    deleteFixed: (v: number, id: number) => write('/fixed-expenses/' + id, v, 'DELETE'),
    goals: () => call<List<GoalView>>('/goals'),
    goal: (id: number) => call<Detail<GoalView>>('/goals/' + id),
    createGoal: (v: number, input: GoalInput & Funding) => write('/goals', v, 'POST', input),
    updateGoal: (v: number, id: number, input: GoalInput) => write('/goals/' + id, v, 'PUT', input),
    deleteGoal: (v: number, id: number) => write('/goals/' + id, v, 'DELETE'),
    setPrimary: (v: number, id: number) => write('/goals/' + id + '/primary', v, 'PUT'),
    history: (id: number) => call<List<Deposit>>('/goals/' + id + '/history'),
    deposit: (v: number, id: number, input: Funding) => write('/goals/' + id + '/deposits', v, 'POST', input),
    applyTips: (v: number, id: number, cuts: Cut[]) => write('/goals/' + id + '/tips', v, 'POST', { cuts }),
    tips: () => call<List<Tip>>('/savings/tips'),
    comparison: () => call<List<Comparison>>('/savings/comparison'),
    autoSaving: () => call<Detail<Automatic>>('/auto-saving'),
    setAutoSaving: (v: number, id: number | null) =>
      write('/auto-saving', v, 'PUT', id === null ? { enabled: false } : { enabled: true, goalId: id }),
    executeAutoSaving: (v: number) => write('/auto-saving/execute', v, 'POST'),
    calendar: (accessToken: string, pageToken?: string) =>
      call<CalendarPage>('/calendar/google' + (pageToken ? '?pageToken=' + encodeURIComponent(pageToken) : ''), { accessToken }),
  };
}
