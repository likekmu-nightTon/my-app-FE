export const categories = ['FOOD', 'TRANSIT', 'SUBSCRIPTION', 'SHOPPING', 'CAFE', 'SOCIAL', 'DAILY', 'HOBBY'] as const;
export type Category = (typeof categories)[number];
export type Priority = 'ESSENTIAL' | 'KEEP' | 'REDUCE' | 'INCREASE';
// 기존 7개 항목 계획에서는 카페 또는 약속 예산이 없을 수 있다.
type PlanFields<T> = Record<Exclude<Category, 'CAFE' | 'SOCIAL'>, T> & Partial<Record<'CAFE' | 'SOCIAL', T>>;
export type Amounts = PlanFields<number>;
export type Income = { allowance: number; partTime: number; other: number };
export type Goal = {
  name: string;
  targetDate: string | null;
  targetAmount: number;
  savedAmount: number;
  monthlySaving: number;
};
export type DraftInput = { last: Amounts; priority: PlanFields<Priority> };
export type Plan = DraftInput & { income: Income; budget: Amounts; goal: Goal | null };
export type Option = {
  code: string;
  label: string;
  budgetDelta: Partial<Amounts>;
  savingDelta: number;
  expectedDelta: number;
  totalCutAmount: number;
  availableAfter: number;
  projectedRateAfter: number | null;
};
export type Warning = {
  category: Category;
  budget: number;
  spent: number;
  excess: number;
  available: number;
  options: Option[];
};
export type Summary = {
  incomeTotal: number;
  budgetTotal: number;
  livingCost: number;
  eventCost: number;
  actualSpent: number;
  available: number;
  daysLeft: number | null;
  currentRate: number | null;
  projectedRate: number | null;
};
export type Home = {
  version: number;
  categories: { category: Category; spent: number; reserved?: number; remaining: number }[];
  warnings: Warning[];
} & ({ plan: null; summary: null } | { plan: Plan; summary: Summary });

export type ExpenseInput = { date: string; amount: number; category: Category; memo: string };
export type HistoryItem = { id: number; date: string; memo: string; amount: number } & (
  | { kind: 'EXPENSE'; category: Category }
  | { kind: 'EVENT'; category: null; eventCategory?: EventCategory; startTime?: string }
);
export type EventCategory = 'SOCIAL' | 'FOOD' | 'HOBBY' | 'SHOPPING' | 'OTHER';
export type EventInput = {
  title: string;
  date: string;
  expectedAmount: number | null;
  category?: EventCategory;
  startTime?: string | null;
  googleEventId?: string;
};
export type MonthEvent = EventInput & { eventId: number } & (
    | { status: 'PLANNED' | 'UNESTIMATED'; actualAmount: null }
    | { status: 'SETTLED'; actualAmount: number }
  );
export type Change =
  | ({ action: 'CREATE' } & EventInput)
  | ({ action: 'UPDATE'; eventId: number } & EventInput)
  | { action: 'DELETE'; eventId: number };
export type Preview = {
  version: number;
  availableBefore: number | null;
  availableBeforeAdjustment: number;
  shortfall: number;
  options: Option[];
};
export type EventPreview = Preview & {
  status: 'WITHIN_BUDGET' | 'OVER_BUDGET' | 'UNESTIMATED';
  categoryImpact?: {
    category: Category;
    remainingBefore: number;
    remainingAfter: number;
    categoryShortfall: number;
    monthlyShortfall: number;
  } | null;
};
export type SettlementPreview = Preview & {
  eventId: number;
  expectedAmount: number | null;
  actualAmount: number;
  difference: number | null;
  status: 'UNDER' | 'EXACT' | 'OVER' | 'UNESTIMATED';
};
export type Version = { version: number };
export type ExpenseResult = Version & { expenseId: number; warnings: Warning[] };
export type EventResult = Version & { eventId: number };
