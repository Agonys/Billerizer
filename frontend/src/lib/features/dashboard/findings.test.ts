import type { Schemas } from '@billerizer/api-client';
import { describe, expect, it } from 'vitest';
import { buildFindings } from './findings.ts';

const flow = (moneyIn: string, moneyOut: string) => ({ moneyIn, moneyOut, net: '0.00' });

const quiet: Schemas['CurrencySummaryResponse'] = {
  currency: 'EUR',
  balance: '10.00',
  thisMonth: flow('0.00', '0.00'),
  lastMonthToDate: flow('0.00', '0.00'),
  change: flow('0.00', '0.00'),
  changePercent: { moneyIn: null, moneyOut: null },
  transactionsThisYear: 0,
  biggestExpense: null,
  averageDailySpend: '0.00',
  topCategory: null,
  savingsRate: null,
};

function findings(...currencies: Schemas['CurrencySummaryResponse'][]) {
  const comparedPeriod = { from: '2026-11-01', to: '2026-11-27' };
  return buildFindings(
    { comparedPeriod, accounts: [], currencies },
    { categoryHref: (id) => `/transactions?categoryId=${id}`, locale: 'en-GB' },
  );
}

describe('buildFindings', () => {
  it('has nothing to say without figures', () => {
    expect(findings(quiet)).toEqual([]);
  });

  it('reads more spending from the negative change', () => {
    const [finding] = findings({
      ...quiet,
      lastMonthToDate: flow('0.00', '-10.00'),
      change: flow('0.00', '-5.50'),
    });

    expect(finding?.title).toBe('Spending in EUR is up.');
    expect(finding?.text).toContain('€5.50 more');
  });

  it('keeps the currencies apart and links a named category', () => {
    const topCategory = {
      key: 'abc',
      name: 'Food',
      color: 'red',
      amount: '-20.00',
      percent: '100.0',
    } as const;
    const result = findings({ ...quiet, topCategory }, { ...quiet, currency: 'PLN', topCategory });

    expect(result.map(({ stats }) => stats[0]?.label)).toEqual([
      'Spent per day, EUR',
      'Spent per day, PLN',
    ]);
    expect(result[0]?.link?.href).toBe('/transactions?categoryId=abc');
  });

  it('says when more went out than came in', () => {
    const [finding] = findings({ ...quiet, savingsRate: '-20.0' });

    expect(finding?.title).toBe('More EUR went out than came in.');
  });

  it('leaves a meaningless savings rate out', () => {
    const labels = (savingsRate: string) =>
      findings({ ...quiet, savingsRate })[0]?.stats.map(({ label }) => label);

    expect(labels('-100.0')).toContain('Savings rate');
    expect(labels('-100.1')).not.toContain('Savings rate');
  });
});
