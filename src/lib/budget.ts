import type { Budget, BudgetItem } from './schemas';

export type BudgetSummary = {
  cap: number;
  plannedCosts: number;
  buffer: number;
  remaining: number;
  unallocated: number;
  overBy: number;
  optionalTotal: number;
  totalWithOptional: number;
  byDay: Array<{ day: number; amount: number }>;
  byCategory: Array<{ category: string; amount: number }>;
  reserveItems: BudgetItem[];
  optionalItems: BudgetItem[];
};

export function summarizeBudget(budget: Budget): BudgetSummary {
  const costs = budget.items.filter((item) => item.kind === 'cost');
  const buffers = budget.items.filter((item) => item.kind === 'buffer');
  const options = budget.items.filter((item) => item.kind === 'optional');

  const plannedCosts = sum(costs);
  const buffer = sum(buffers);
  const remaining = budget.capPerPerson - plannedCosts;
  const optionalTotal = sum(options);

  const byDay = Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    return {
      day,
      amount: sum(costs.filter((item) => item.day === day)),
    };
  });

  const categories = new Map<string, number>();
  for (const item of costs) {
    categories.set(item.category, (categories.get(item.category) ?? 0) + item.amount);
  }

  return {
    cap: budget.capPerPerson,
    plannedCosts,
    buffer,
    remaining,
    unallocated: remaining - buffer,
    overBy: Math.max(0, plannedCosts - budget.capPerPerson),
    optionalTotal,
    totalWithOptional: plannedCosts + optionalTotal,
    byDay,
    byCategory: [...categories].map(([category, amount]) => ({ category, amount })),
    reserveItems: buffers,
    optionalItems: options,
  };
}

function sum(items: BudgetItem[]): number {
  return items.reduce((total, item) => total + item.amount, 0);
}

export function formatYuan(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN')}`;
}
