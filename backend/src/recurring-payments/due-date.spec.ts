import { dueDate } from './due-date.js';

describe('dueDate', () => {
  it('is the day of the month', () => {
    expect(dueDate('2026-12', 10)).toBe('2026-12-10');
    expect(dueDate('2026-12', 31)).toBe('2026-12-31');
  });

  it.each([
    ['2026-04', 31, '2026-04-30'],
    ['2026-02', 29, '2026-02-28'],
    ['2026-02', 30, '2026-02-28'],
    ['2026-02', 31, '2026-02-28'],
    ['2028-02', 29, '2028-02-29'],
    ['2028-02', 31, '2028-02-29'],
  ])('is the last day of a short month: %s, day %i', (month, day, due) => {
    expect(dueDate(month, day)).toBe(due);
  });
});
