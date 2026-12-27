import { monthsBefore } from '../common/dates.js';
import { bucketDates, lastMonthToDate, periodOf } from './range.js';

describe('periodOf', () => {
  // A Tuesday.
  const today = '2026-12-15';

  it.each([
    ['month', '2026-12-01', 'day'],
    ['1m', '2026-11-16', 'day'],
    // Back to the Monday of the week.
    ['3m', '2026-09-14', 'week'],
    ['6m', '2026-06-15', 'week'],
    // Twelve and 36 months, this one included.
    ['1y', '2026-01-01', 'month'],
    ['3y', '2024-01-01', 'month'],
  ] as const)('%s starts on %s by %s', (range, from, bucket) => {
    expect(periodOf(range, today)).toEqual({ from, to: today, bucket });
  });

  it.each([
    ['2026-12-01', '2026-12-01', 'day'],
    ['2026-09-03', '2026-08-31', 'week'],
    ['2025-03-20', '2025-03-01', 'month'],
  ])('all, with data since %s, starts on %s by %s', (oldest, from, bucket) => {
    expect(periodOf('all', today, oldest)).toEqual({
      from,
      to: today,
      bucket,
    });
  });

  it('covers only today without past data', () => {
    const only = { from: today, to: today, bucket: 'day' };
    expect(periodOf('all', today)).toEqual(only);
    expect(periodOf('all', today, '2027-01-01')).toEqual(only);
  });
});

describe('bucketDates', () => {
  it.each([
    ['day', '2026-02-27', '2026-03-01', ['02-27', '02-28', '03-01']],
    ['week', '2026-03-02', '2026-03-16', ['03-02', '03-09', '03-16']],
    ['month', '2026-01-01', '2026-03-15', ['01-01', '02-01', '03-01']],
  ] as const)('lists every %s', (bucket, from, to, expected) => {
    expect(bucketDates({ from, to, bucket })).toEqual(
      expected.map((day) => `2026-${day}`),
    );
  });
});

describe('lastMonthToDate', () => {
  it.each([
    ['2026-06-15', '2026-05-01', '2026-05-15'],
    ['2026-01-01', '2025-12-01', '2025-12-01'],
    // February has no 30th.
    ['2026-03-30', '2026-02-01', '2026-02-28'],
    // Month ends compare whole months, longer ones too.
    ['2026-02-28', '2026-01-01', '2026-01-31'],
    ['2026-04-30', '2026-03-01', '2026-03-31'],
    ['2026-03-31', '2026-02-01', '2026-02-28'],
    // Not the end of a leap February.
    ['2028-02-28', '2028-01-01', '2028-01-28'],
  ])('%s is compared with %s to %s', (today, from, to) => {
    expect(lastMonthToDate(today)).toEqual({ from, to });
  });
});

describe('monthsBefore', () => {
  it.each([
    ['2026-03-31', 1, '2026-02-28'],
    ['2028-03-31', 1, '2028-02-29'],
    ['2026-01-15', 1, '2025-12-15'],
    ['2026-05-31', 12, '2025-05-31'],
  ])('%s minus %i is %s', (date, months, expected) => {
    expect(monthsBefore(date, months)).toBe(expected);
  });
});
