import { describe, expect, it } from 'vitest';
import { validateContent } from '../../src/lib/validate';
import { summarizeBudget } from '../../src/lib/budget';
import { getBudget, getChecklist, getTrip } from '../../src/lib/content';

describe('project content', () => {
  it('passes cross-file validation', () => {
    const result = validateContent();
    expect(result.errors).toEqual([]);
  });

  it('keeps the planned costs within the trip budget', () => {
    const trip = getTrip();
    const budget = getBudget();
    const summary = summarizeBudget(budget);
    expect(summary.cap).toBe(trip.budgetPerPerson);
    expect(summary.plannedCosts).toBeLessThanOrEqual(summary.cap);
    expect(summary.overBy).toBe(0);
    expect(summary.buffer).toBeLessThanOrEqual(summary.remaining);
    expect(summary.byDay.reduce((total, item) => total + item.amount, 0)).toBe(
      summary.plannedCosts
    );
  });

  it('keeps optional add-ons out of the base plan', () => {
    const budget = getBudget();
    const summary = summarizeBudget(budget);
    const costSum = budget.items
      .filter((item) => item.kind === 'cost')
      .reduce((total, item) => total + item.amount, 0);
    const optionalSum = budget.items
      .filter((item) => item.kind === 'optional')
      .reduce((total, item) => total + item.amount, 0);
    expect(summary.plannedCosts).toBe(costSum);
    expect(summary.optionalTotal).toBe(optionalSum);
    expect(summary.totalWithOptional).toBe(costSum + optionalSum);
  });

  it('has a unique id for every checklist item', () => {
    const checklist = getChecklist();
    const ids = checklist.groups.flatMap((group) => group.items.map((item) => item.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(10);
  });
});
