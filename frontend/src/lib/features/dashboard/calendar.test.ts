import { describe, expect, it } from 'vitest';
import { monthGrid } from './calendar.ts';

describe('monthGrid', () => {
  it('fills whole weeks from Monday', () => {
    const days = monthGrid('2026-12-01');

    expect(days).toHaveLength(35);
    expect(days[0]).toBe('2026-11-30');
    expect(days.at(-1)).toBe('2027-01-03');
  });

  it('adds no week to a month that starts on a Monday and fits', () => {
    expect(monthGrid('2027-02-01')).toHaveLength(28);
  });
});
