import { describe, expect, it } from 'vitest';
import { enumerateDates, formatDate, formatDateRange, weekday } from '../../src/lib/dates';

describe('date helpers', () => {
  it('does not shift dates across time zones', () => {
    expect(weekday('2027-01-23')).toBe('周六');
    expect(formatDate('2027-01-23')).toBe('1 月 23 日');
    expect(formatDate('2027-01-23', true)).toBe('1 月 23 日 · 周六');
  });

  it('formats the trip range', () => {
    expect(formatDateRange('2027-01-23', '2027-01-29')).toBe('2027 年 1 月 23 日—1 月 29 日');
  });

  it('enumerates all seven dates inclusively', () => {
    const dates = enumerateDates('2027-01-23', '2027-01-29');
    expect(dates).toHaveLength(7);
    expect(dates[0]).toBe('2027-01-23');
    expect(dates.at(-1)).toBe('2027-01-29');
  });
});
