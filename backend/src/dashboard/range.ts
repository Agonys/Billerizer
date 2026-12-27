export const RANGES = ['month', '1m', '3m', '6m', '1y', '3y', 'all'] as const;
export const BUCKETS = ['day', 'week', 'month'] as const;

export type Range = (typeof RANGES)[number];
export type Bucket = (typeof BUCKETS)[number];

/** Dates are YYYY-MM-DD, both ends included. */
export interface Period {
  from: string;
  to: string;
  bucket: Bucket;
}

const MONTHS = { '1m': 1, '3m': 3, '6m': 6, '1y': 12, '3y': 36 } as const;

const BUCKET_OF = {
  '1m': 'day',
  '3m': 'week',
  '6m': 'week',
  '1y': 'month',
  '3y': 'month',
} as const;

/**
 * The period that a range covers, up to today. It starts where a bucket starts
 * (Monday, or the 1st), so that the first bar of a chart is a whole one.
 * `month` is the current month by days.
 * `all` starts at `oldest`, the first day there is data for.
 */
export function periodOf(range: Range, today: string, oldest?: string): Period {
  if (range === 'month') {
    return { from: startOfMonth(today), to: today, bucket: 'day' };
  }

  if (range === 'all') {
    const first = oldest && oldest < today ? oldest : today;
    const bucket =
      first > monthsBefore(today, 1)
        ? 'day'
        : first > monthsBefore(today, 6)
          ? 'week'
          : 'month';
    return { from: startOfBucket(first, bucket), to: today, bucket };
  }

  const bucket = BUCKET_OF[range];
  // Monthly ranges count whole months, the current one included.
  const first =
    bucket === 'month'
      ? monthsBefore(startOfMonth(today), MONTHS[range] - 1)
      : addDays(monthsBefore(today, MONTHS[range]), 1);
  return { from: startOfBucket(first, bucket), to: today, bucket };
}

/** The first day of every bucket of a period. */
export function bucketDates({ from, to, bucket }: Period): string[] {
  const next = (date: string) =>
    bucket === 'month'
      ? monthsBefore(date, -1)
      : addDays(date, bucket === 'week' ? 7 : 1);

  const dates: string[] = [];
  for (let date = from; date <= to; date = next(date)) dates.push(date);
  return dates;
}

/**
 * The part of last month that this month so far is compared with: up to the
 * same day, or the last day of a shorter month. On the last day of a month it
 * is the whole of last month.
 */
export function lastMonthToDate(today: string): { from: string; to: string } {
  const monthStart = startOfMonth(today);
  const isMonthEnd = addDays(today, 1).endsWith('-01');
  return {
    from: monthsBefore(monthStart, 1),
    to: isMonthEnd ? addDays(monthStart, -1) : monthsBefore(today, 1),
  };
}

export const startOfMonth = (date: string) => `${date.slice(0, 7)}-01`;

export const startOfYear = (date: string) => `${date.slice(0, 4)}-01-01`;

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return toIsoDate(result);
}

/** The same day some months earlier, or the last day of a shorter month. */
export function monthsBefore(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number);
  // Day 0 is the last day of the month before.
  const lastDay = new Date(Date.UTC(year, month - months, 0)).getUTCDate();
  return toIsoDate(
    new Date(Date.UTC(year, month - 1 - months, Math.min(day, lastDay))),
  );
}

function startOfBucket(date: string, bucket: Bucket): string {
  if (bucket === 'day') return date;
  if (bucket === 'month') return startOfMonth(date);
  // getUTCDay() counts from Sunday; weeks here start on Monday, as in SQL.
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}

const toIsoDate = (date: Date) => date.toISOString().slice(0, 10);
