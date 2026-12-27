<!-- The dashboard. Each widget loads what it shows and fits whatever size it is given. -->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
  import { refreshAll } from '$app/navigation';
  import Calendar from '#lib/features/dashboard/calendar.svelte';
  import { findCurrency, selectCurrency } from '#lib/features/dashboard/currency.svelte.ts';
  import DashboardGrid from '#lib/features/dashboard/dashboard-grid.svelte';
  import Distribution from '#lib/features/dashboard/distribution.svelte';
  import { buildFindings } from '#lib/features/dashboard/findings.ts';
  import RecentTransactions from '#lib/features/dashboard/recent-transactions.svelte';
  import SpendingChart from '#lib/features/dashboard/spending-chart.svelte';
  import StatCards from '#lib/features/dashboard/stat-cards.svelte';
  import PaymentDialog from '#lib/features/recurring-payments/payment-dialog.svelte';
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

  let isEditing = $state(false);
  let isNarrow = $state(false);
  let grid = $state<DashboardGrid>();

  const summary = $derived(data.accountSummary);
  const figures = $derived(findCurrency(summary));
  const accountId = $derived(data.selectedAccount?.id);
  /** The day of the calendar a new recurring payment starts with. */
  let newPaymentDate = $state<string>();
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
    <div class="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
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
      {#if figures && !isNarrow}
        {#if isEditing}
          <span class="text-muted-foreground text-xs">
            Drag a widget by its handle, resize it from any edge or corner.
          </span>
          <div class="flex gap-2">
            <Button variant="ghost" onclick={() => grid?.reset()}>Reset</Button>
            <Button onclick={() => (isEditing = false)}><Check /> Done</Button>
          </div>
        {:else}
          <Button variant="secondary" onclick={() => (isEditing = true)}>
            <LayoutDashboard /> Edit layout
          </Button>
        {/if}
      {/if}
    </div>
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
  {#snippet stats()}
    <StatCards
      {figures}
      comparedPeriod={summary.comparedPeriod}
      account={data.selectedAccount}
      version={summary}
    />
  {/snippet}
  {#snippet chart()}
    <SpendingChart currency={figures.currency} {accountId} version={summary} />
  {/snippet}
  {#snippet cat()}
    <CatCard {findings} class="h-full" />
  {/snippet}
  {#snippet distribution()}
    <Distribution currency={figures.currency} {accountId} version={summary} />
  {/snippet}
  {#snippet calendar()}
    <Calendar
      accounts={data.accounts}
      categories={data.categories}
      {accountId}
      version={summary}
      onadd={openNewTransaction}
      onaddpayment={(date) => (newPaymentDate = date)}
    />
  {/snippet}
  {#snippet recent()}
    <RecentTransactions
      accounts={data.accounts}
      categories={data.categories}
      {accountId}
      allHref={listHref(DEFAULT_FILTERS)}
      version={summary}
    />
  {/snippet}

  <DashboardGrid
    bind:this={grid}
    bind:isNarrow
    {isEditing}
    userId={data.user.id}
    widgets={{
      stats,
      chart,
      cat: findings.length > 0 ? cat : undefined,
      distribution,
      calendar,
      recent,
    }}
  />
{/if}

{#if newPaymentDate}
  <PaymentDialog
    categories={data.categories}
    currency={data.selectedAccount?.currency ?? figures?.currency}
    dayOfMonth={Number(newPaymentDate.slice(8))}
    onsaved={refreshAll}
    onclose={() => (newPaymentDate = undefined)}
  />
{/if}
