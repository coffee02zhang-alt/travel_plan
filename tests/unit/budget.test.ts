import { describe, expect, it } from 'vitest';
import { summarizeBudget, formatYuan } from '../../src/lib/budget';
import type { Budget } from '../../src/lib/schemas';

const budget: Budget = {
  capPerPerson: 300,
  items: [
    {
      id: 'stay',
      label: '住宿',
      category: '住宿',
      amount: 100,
      day: 1,
      kind: 'cost',
      status: 'estimate',
      sources: [],
    },
    {
      id: 'food',
      label: '餐饮',
      category: '餐饮',
      amount: 50,
      day: 1,
      kind: 'cost',
      status: 'estimate',
      sources: [],
    },
    {
      id: 'ticket',
      label: '门票',
      category: '门票',
      amount: 80,
      day: 2,
      kind: 'cost',
      status: 'confirmed',
      sources: [],
    },
    {
      id: 'reserve',
      label: '机动金',
      category: '机动',
      amount: 40,
      day: null,
      kind: 'buffer',
      status: 'estimate',
      sources: [],
    },
    {
      id: 'upgrade',
      label: '升舱',
      category: '可选',
      amount: 25,
      day: 2,
      kind: 'optional',
      status: 'confirmed',
      sources: [],
    },
  ],
};

describe('summarizeBudget', () => {
  it('keeps optional items out of the planned total', () => {
    const summary = summarizeBudget(budget);
    expect(summary.plannedCosts).toBe(230);
    expect(summary.buffer).toBe(40);
    expect(summary.optionalTotal).toBe(25);
    expect(summary.totalWithOptional).toBe(255);
    expect(summary.overBy).toBe(0);
  });

  it('calculates what is left after planned costs and buffer', () => {
    const summary = summarizeBudget(budget);
    expect(summary.remaining).toBe(70);
    expect(summary.unallocated).toBe(30);
  });

  it('groups costs by day and leaves out optional upgrades', () => {
    const summary = summarizeBudget(budget);
    expect(summary.byDay).toHaveLength(7);
    expect(summary.byDay[0].amount).toBe(150);
    expect(summary.byDay[1].amount).toBe(80);
    expect(summary.byDay[2].amount).toBe(0);
  });

  it('reports overspend when planned costs pass the cap', () => {
    const expensive: Budget = {
      capPerPerson: 100,
      items: [{ ...budget.items[0], amount: 120 }],
    };
    const summary = summarizeBudget(expensive);
    expect(summary.overBy).toBe(20);
    expect(summary.remaining).toBe(-20);
  });
});

describe('formatYuan', () => {
  it('shows whole yuan without decimals', () => {
    expect(formatYuan(2500)).toBe('¥2,500');
    expect(formatYuan(58)).toBe('¥58');
  });
});
