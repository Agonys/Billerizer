<!-- Balance, money out, money in, the number of transactions and what is still due, in one currency. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { formatDay, formatDays, formatPart, today } from '#lib/shared/dates.ts';
  import { formatMoney, formatPercent, hasAmount } from '#lib/shared/money.ts';
  import { createResource } from '#lib/shared/resource.svelte.ts';
  import { loadBalanceHistory, loadMonthlyFlows } from './api.ts';
  import { monthlyHistory } from './history.ts';
  import StatCard from './stat-card.svelte';
  import UpcomingCard from './upcoming-card.svelte';

  interface Props {
    figures: Schemas['CurrencySummaryResponse'];
    comparedPeriod: Schemas['ComparedPeriodResponse'];
    /** Undefined for all accounts. */
    account?: Schemas['AccountResponse'];
    /** Loads again when this changes. */
    version: unknown;
  }

  let { figures, comparedPeriod, account, version }: Props = $props();

  const now = today();
  const resource = createResource(async () => {
    void version;
    const accountId = account?.id;
    const [balance, flows] = await Promise.all([
      loadBalanceHistory('1y', accountId),
      loadMonthlyFlows(accountId),
    ]);
    return { balance, flows };
  });

  const history = $derived(
    resource.data && monthlyHistory(resource.data.balance, resource.data.flows, figures.currency),
  );

  const money = (amount: string, isSigned = false) =>
    formatMoney(amount, figures.currency, { isSigned });
  const month = formatPart(now, { month: 'long' });
  const compared = $derived(formatDays(comparedPeriod.from, comparedPeriod.to));
</script>

<!-- How this month so far differs from the same days of the last one. -->
{#snippet change(amount: string, before: string, percent: string | null, isGood: boolean)}
  {#if percent === null}
    Nothing to compare with in {compared}
  {:else if !hasAmount(amount)}
    The same as {compared}
  {:else}
    <span class={isGood ? 'text-money-in' : 'text-money-out'}>
      <!-- Money out is negative: its size grew if the change points the same way. -->
      {amount.startsWith('-') === before.startsWith('-') ? '▲' : '▼'}
      {formatPercent(percent)}
    </span>
    vs {compared}
  {/if}
{/snippet}

<!-- Fills its widget: five across, fewer only where the dashboard stacks its widgets. -->
<div class="@container/stats h-full">
  <!-- With two or three across, the last card takes the room that would stay empty. -->
  <div
    class="grid h-full auto-rows-fr gap-2 @sm/stats:grid-cols-2 @sm/stats:*:last:col-span-2 @xl/stats:grid-cols-3 @3xl/stats:grid-cols-5 @3xl/stats:*:last:col-span-1 @6xl/stats:gap-4"
  >
    <StatCard
      title={account ? `Balance, ${account.name}` : 'Balance, all accounts'}
      value={money(figures.balance)}
      history={history?.balance}
      historyClass="text-primary"
    >
      {#snippet note()}
        <span class={figures.thisMonth.net.startsWith('-') ? 'text-money-out' : 'text-money-in'}>
          {money(figures.thisMonth.net, true)}
        </span>
        since {formatDay(`${now.slice(0, 7)}-01`)}
      {/snippet}
    </StatCard>

    <StatCard
      title="Spent in {month}"
      value={money(figures.thisMonth.moneyOut)}
      valueClass="text-money-out"
      history={history?.spent}
      historyClass="text-money-out"
    >
      {#snippet note()}
        {@render change(
          figures.change.moneyOut,
          figures.lastMonthToDate.moneyOut,
          figures.changePercent.moneyOut,
          !figures.change.moneyOut.startsWith('-'),
        )}
      {/snippet}
    </StatCard>

    <StatCard
      title="Money in, {month}"
      value={money(figures.thisMonth.moneyIn, true)}
      valueClass="text-money-in"
      history={history?.moneyIn}
      historyClass="text-money-in"
    >
      {#snippet note()}
        {@render change(
          figures.change.moneyIn,
          figures.lastMonthToDate.moneyIn,
          figures.changePercent.moneyIn,
          !figures.change.moneyIn.startsWith('-'),
        )}
      {/snippet}
    </StatCard>

    <StatCard
      title="Transactions this year"
      value={String(figures.transactionsThisYear)}
      history={history?.count}
      historyClass="text-primary"
      isFromZero
    >
      {#snippet note()}
        {#if history}{history.count.at(-1)} in {month}{:else}&nbsp;{/if}
      {/snippet}
    </StatCard>

    <UpcomingCard currency={figures.currency} {version} />
  </div>
</div>
