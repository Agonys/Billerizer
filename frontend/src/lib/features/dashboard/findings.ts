// Turns the month's figures into sentences. Every amount comes from the API as it is: comparing and
// adding up happen there, here only the sign of a string is read.
import type { Schemas } from '@billerizer/api-client';
import { formatDate } from '#lib/shared/dates.ts';
import { formatMoney, hasAmount, withoutSign } from '#lib/shared/money.ts';
import type { Finding } from '#lib/shared/ui/cat-card/finding.ts';

type Figures = Schemas['CurrencySummaryResponse'];

interface Options {
  /** The transactions of a category, this month. */
  categoryHref: (categoryId: string) => string;
  /** Only for tests: the browser's own is used otherwise. */
  locale?: string;
}

const LOWEST_SAVINGS_RATE = -100;

/** Per currency, one after the other: amounts of two currencies are never mixed. */
export function buildFindings(
  summary: Schemas['SummaryResponse'],
  { categoryHref, locale }: Options,
): Finding[] {
  const { comparedPeriod, currencies } = summary;
  const percent = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'percent',
    maximumFractionDigits: 1,
  });

  return currencies.flatMap((figures) => {
    const { currency } = figures;
    const money = (amount: string) => formatMoney(amount, currency, { locale });
    const rate = figures.savingsRate as Intl.StringNumericLiteral | null;
    // Spending more than twice the income, say a lone refund against the rent, makes a rate of
    // thousands of percent below zero that says nothing.
    const isRateShown = rate !== null && Number(rate) >= LOWEST_SAVINGS_RATE;
    const stats = [
      { label: `Spent per day, ${currency}`, value: money(withoutSign(figures.averageDailySpend)) },
      ...(isRateShown ? [{ label: 'Savings rate', value: percent.format(rate) }] : []),
      { label: 'Transactions this year', value: String(figures.transactionsThisYear) },
    ];
    const findings: Omit<Finding, 'stats'>[] = [];

    const change = figures.change.moneyOut;
    if (hasAmount(figures.lastMonthToDate.moneyOut) && hasAmount(change)) {
      // Money out is negative, so a negative change means more went out.
      const isMore = change.startsWith('-');
      const period = `${formatDate(comparedPeriod.from)} – ${formatDate(comparedPeriod.to)}`;
      findings.push({
        title: `Spending in ${currency} is ${isMore ? 'up' : 'down'}.`,
        text: `${money(withoutSign(change))} ${isMore ? 'more' : 'less'} has gone out this month than in ${period}.`,
      });
    }

    const top = figures.topCategory;
    if (top) findings.push(topCategoryFinding(top, money, categoryHref));

    const expense = figures.biggestExpense;
    if (expense) {
      findings.push({
        title: `Biggest payment in ${currency} this month.`,
        text: `“${expense.title}”, ${money(expense.amount)} on ${formatDate(expense.bookedOn)}.`,
      });
    }

    if (rate !== null) {
      const isShort = rate.startsWith('-');
      findings.push({
        title: isShort
          ? `More ${currency} went out than came in.`
          : `You kept ${percent.format(rate)} of this month’s ${currency} income.`,
        text: `${money(figures.thisMonth.moneyIn)} came in and ${money(withoutSign(figures.thisMonth.moneyOut))} went out.`,
      });
    }

    return findings.map((finding) => ({ ...finding, stats }));
  });
}

function topCategoryFinding(
  { key, name, amount }: NonNullable<Figures['topCategory']>,
  money: (amount: string) => string,
  categoryHref: Options['categoryHref'],
): Omit<Finding, 'stats'> {
  const spent = money(withoutSign(amount));

  // Without a name it is the spending that has no category, which the list can't filter for.
  if (name === null) {
    return {
      title: 'Uncategorised spending leads this month.',
      text: `${spent} has gone out without a category.`,
    };
  }

  return {
    title: `${name} takes the most this month.`,
    text: `${spent} has gone out on it so far.`,
    link: { label: 'Show transactions', href: categoryHref(key) },
  };
}
