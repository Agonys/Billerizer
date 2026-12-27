import { describe, expect, it } from 'vitest';
import { axisTicks, bucketRows } from './chart.ts';

describe('axisTicks', () => {
  it('takes round steps up past the highest value', () => {
    expect(axisTicks(6842)).toEqual([0, 2500, 5000, 7500]);
    expect(axisTicks(9000)).toEqual([0, 5000, 10000]);
    expect(axisTicks(0)).toEqual([0]);
  });
});

describe('bucketRows', () => {
  it('keeps the order of the amounts but puts the rest last', () => {
    const category = (key: string) => ({
      key,
      name: key,
      color: null,
      amount: '-1.00',
      percent: '1.0',
    });
    const bucket = {
      date: '2026-01-01',
      total: '-16.00',
      amounts: [
        { key: 'rest', amount: '-9.00' },
        { key: 'uncategorised', amount: '-5.00' },
        { key: 'a', amount: '-2.00' },
      ],
    };
    const history = {
      currency: 'EUR',
      total: '-16.00',
      categories: [category('a'), category('uncategorised'), category('rest')],
      buckets: [bucket],
    };

    expect(bucketRows(history, bucket).map(({ key }) => key)).toEqual([
      'uncategorised',
      'a',
      'rest',
    ]);
  });
});
