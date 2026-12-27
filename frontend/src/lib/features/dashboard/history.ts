// The last twelve months of each stat card, as numbers that only draw a line.
import type { Schemas } from '@billerizer/api-client';
import { size } from './chart.ts';

export function monthlyHistory(
  balance: Schemas['BalanceHistoryResponse'],
  flows: Schemas['MonthlyFlowsResponse'],
  currency: string,
) {
  const points = balance.currencies.find((item) => item.currency === currency)?.points ?? [];
  const months = flows.currencies.find((item) => item.currency === currency)?.months ?? [];

  return {
    balance: points.map((point) => Number(point.balance)),
    spent: months.map(({ moneyOut }) => size(moneyOut)),
    moneyIn: months.map(({ moneyIn }) => size(moneyIn)),
    count: months.map(({ transactions }) => transactions),
  };
}
