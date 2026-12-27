<!-- The dashboard. Each widget loads what it shows and fits whatever width it is given. -->
<script lang="ts">
  import Calendar from '#lib/features/dashboard/calendar.svelte';
  import { findCurrency, selectCurrency } from '#lib/features/dashboard/currency.svelte.ts';
  import Distribution from '#lib/features/dashboard/distribution.svelte';
  import { buildFindings } from '#lib/features/dashboard/findings.ts';
  import RecentTransactions from '#lib/features/dashboard/recent-transactions.svelte';
  import SpendingChart from '#lib/features/dashboard/spending-chart.svelte';
  import StatCards from '#lib/features/dashboard/stat-cards.svelte';
  import { DEFAULT_FILTERS, listHref } from '#lib/features/transactions/filters.ts';
  import { openNewTransaction } from '#lib/features/transactions/new-transaction.svelte.ts';
  import { today } from '#lib/shared/dates.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import CatCard from '#lib/shared/ui/cat-card/cat-card.svelte';
  import EmptyState from '#lib/shared/ui/empty-state/empty-state.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
  import Segmented from '#lib/shared/ui/segmented/segmented.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const summary = $derived(data.accountSummary);
  const figures = $derived(findCurrency(summary));
  const accountId = $derived(data.selectedAccount?.id);
  const currencyOptions = $derived(
    summary.currencies.map(({ currency }) => ({ value: currency, label: currency })),
  );

  // The same days and direction as the finding's figure.
  function categoryHref(categoryId: string) {
    const to = today();
    const from = `${to.slice(0, 8)}01`;
    return listHref({ ...DEFAULT_FILTERS, categoryId, from, to, direction: 'out' });
  }

  const findings = $derived(
    figures ? buildFindings({ ...summary, currencies: [figures] }, { categoryHref }) : [],
  );
</script>

<PageHeader title="Dashboard">
  {#snippet actions()}
    {#if figures && currencyOptions.length > 1}
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground text-xs">Totals in</span>
        <Segmented
          label="Currency of the totals"
          options={currencyOptions}
          bind:value={() => figures.currency, selectCurrency}
        />
      </div>
    {/if}
  {/snippet}
</PageHeader>

{#if !figures}
  <EmptyState message="Nothing to show yet. Add your first transaction or import your bank’s.">
    <div class="flex gap-2">
      <Button onclick={() => openNewTransaction()}>Add transaction</Button>
      <Button variant="secondary" href="/import">Import</Button>
    </div>
  </EmptyState>
{:else}
  <StatCards
    {figures}
    comparedPeriod={summary.comparedPeriod}
    account={data.selectedAccount}
    version={summary}
  />

  <div class="@container">
    <div class="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div class="flex min-w-0 flex-col gap-4">
        <SpendingChart currency={figures.currency} {accountId} version={summary} />
        <!-- Side by side when both have room; the donut takes it all if the cat has nothing. -->
        <div class="flex flex-wrap items-start gap-4">
          <CatCard {findings} class="min-w-0 flex-[1_1_20rem]" />
          <div class="min-w-0 flex-[1_1_18rem]">
            <Distribution currency={figures.currency} {accountId} version={summary} />
          </div>
        </div>
      </div>
      <div class="flex min-w-0 flex-col gap-4">
        <Calendar
          accounts={data.accounts}
          categories={data.categories}
          {accountId}
          version={summary}
          onadd={openNewTransaction}
        />
        <RecentTransactions
          accounts={data.accounts}
          categories={data.categories}
          {accountId}
          allHref={listHref(DEFAULT_FILTERS)}
          version={summary}
        />
      </div>
    </div>
  </div>
{/if}
