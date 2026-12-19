import { describe, expect, it } from 'vitest';
import { validateContent } from '../../src/lib/validate';
import { summarizeBudget } from '../../src/lib/budget';
import { getBudget, getChecklist, getTrip } from '../../src/lib/content';

describe('project content', () => {
  it('passes cross-file validation', () => {
    const result = validateContent();
    expect(result.errors).toEqual([]);
  });

  it('keeps the seven-day plan within the 2500 yuan cap', () => {
    const trip = getTrip();
    const summary = summarizeBudget(getBudget());
    expect(trip.startDate).toBe('2027-01-23');
    expect(trip.endDate).toBe('2027-01-29');
    expect(summary.cap).toBe(2500);
    expect(summary.plannedCosts).toBe(2442);
    expect(summary.remaining).toBe(58);
    expect(summary.buffer).toBe(58);
    expect(summary.overBy).toBe(0);
  });

  it('keeps optional add-ons out of the base plan', () => {
    const summary = summarizeBudget(getBudget());
    expect(summary.optionalTotal).toBe(25);
    expect(summary.totalWithOptional).toBe(2467);
  });

  it('has a unique id for every checklist item', () => {
    const checklist = getChecklist();
    const ids = checklist.groups.flatMap((group) => group.items.map((item) => item.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(10);
  });
});
