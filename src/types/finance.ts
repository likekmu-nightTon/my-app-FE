import type { Category, EventCategory, Goal, Version } from './api';

export type Saved = Version & { targetId: number };
export type List<T> = Version & { items: T[] };
export type Detail<T> = Version & { item: T };
export type IncomeKind = 'PART_TIME' | 'ALLOWANCE' | 'SECONDHAND' | 'SCHOLARSHIP' | 'CASHBACK' | 'OTHER';
export type IncomeInput = { date: string; name: string; amount: number; category: IncomeKind; goalId: number | null };
export type ExtraIncome = IncomeInput & { incomeId: number };
export type FixedInput = {
  name: string;
  amount: number;
  category: 'TELECOM' | 'SUBSCRIPTION' | 'TRANSPORT' | 'HOUSING' | 'INSURANCE' | 'SCHOOL' | 'ETC';
  cycle: 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  payDay: number;
  payMonth?: number | null;
  includedInBudget: boolean;
};
export type Fixed = FixedInput & { fixedId: number; monthlyAmount: number };
export type GoalKind = 'TRAVEL' | 'ELECTRONICS' | 'EMERGENCY' | 'EDUCATION' | 'SHOPPING' | 'OTHER';
export type GoalView = Goal & {
  goalId: number; originMonth: string; primary: boolean; category: GoalKind;
  deposited: number; daysLeft: number | null; remainingAmount: number;
  requiredMonthlySaving: number | null; currentRate: number; projectedRate: number;
};
export type Tip = { tipId: string; category: Category; title: string; amount: number; maxAmount: number };
export type Cut = { category: Category; amount: number; tipId?: string };
export type Funding = { fromSpare?: number; fromPlanned?: number; cuts?: Cut[] };
export type GoalInput = Pick<Goal, 'name' | 'targetDate' | 'targetAmount'> &
  Partial<Pick<Goal, 'monthlySaving' | 'savedAmount'>> & { category: GoalKind };
export type Deposit = {
  source: 'INCOME' | 'SPARE' | 'PLANNED' | 'CUT' | 'TIP' | 'AUTO' | 'ADJUSTMENT';
  id: number; date: string; amount: number; category: Category | IncomeKind | null; tipId: string | null; name: string | null;
};
export type Automatic = { enabled: boolean; goalId: number | null; processedOn: string | null; amount: number };
export type Comparison = {
  category: Category; lastMonth: number; budget: number; spent: number; remaining: number;
  projected: number; difference: number; usageRate: number | null;
};
export type Finance = Version & {
  totals: {
    additionalIncome: number; fixedCost: number; otherMonthlySaving: number; deposited: number;
    includedFixed: Partial<Record<Category, number>>;
  } | null;
  goals: GoalView[]; incomes: ExtraIncome[]; fixedExpenses: Fixed[]; autoSaving: Automatic; tips: Tip[];
};
export type RecordEntry = { id: number; name: string; date: string; amount: number } & (
  | { kind: 'INCOME'; category: IncomeKind; goalId: number | null }
  | { kind: 'EXPENSE'; category: Category }
  | { kind: 'EVENT'; category: EventCategory | null; startTime: string | null }
);
export type Ledger = List<RecordEntry> & { baseIncome: number; incomeTotal: number; expenseTotal: number };
export type Candidate = {
  googleEventId: string; title: string; date: string; startTime: string | null; allDay: boolean; alreadyImported: boolean;
};
export type CalendarPage = List<Candidate> & { nextPageToken: string | null };
export type Allocation = { optionCode: string; amount: number };
export type Leftover = { type: 'AVAILABLE' } | { type: 'GOAL'; goalId: number } | { type: 'CATEGORY'; category: Category };
export type Adjustment = Version & { recoveredAmount?: number; leftoverAmount?: number; leftover?: Leftover };
