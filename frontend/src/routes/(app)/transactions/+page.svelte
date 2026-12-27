<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { SvelteSet } from 'svelte/reactivity';
  import { afterNavigate, refreshAll } from '$app/navigation';
  import { deleteTransaction } from '#lib/features/transactions/api.ts';
  import { isFiltered, listHref, PAGE_SIZE } from '#lib/features/transactions/filters.ts';
  import { openNewTransaction } from '#lib/features/transactions/new-transaction.svelte.ts';
  import SelectionPanel from '#lib/features/transactions/selection-panel.svelte';
  import TransactionDialog from '#lib/features/transactions/transaction-dialog.svelte';
  import TransactionFilters from '#lib/features/transactions/transaction-filters.svelte';
  import TransactionTable from '#lib/features/transactions/transaction-table.svelte';
  import { formatDate } from '#lib/shared/dates.ts';
  import { formatMoney } from '#lib/shared/money.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import ConfirmDialog from '#lib/shared/ui/confirm-dialog/confirm-dialog.svelte';
  import EmptyState from '#lib/shared/ui/empty-state/empty-state.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
  import Pagination from '#lib/shared/ui/pagination/pagination.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  let edited = $state<Schemas['TransactionResponse']>();
  let deleted = $state<Schemas['TransactionResponse']>();

  const selected = new SvelteSet<string>();
  const selectedRows = $derived(data.transactions.items.filter(({ id }) => selected.has(id)));
  // Another page or filter shows other rows.
  afterNavigate(() => selected.clear());

  function describe({ accountId, amount, bookedOn, title }: Schemas['TransactionResponse']) {
    const currency = data.accounts.find((account) => account.id === accountId)?.currency;
    const money = currency ? formatMoney(amount, currency, { isSigned: true }) : amount;
    return `“${title}”, ${money} on ${formatDate(bookedOn)}. This can’t be undone.`;
  }
</script>

<PageHeader title="Transactions" />

{#if data.transactions.total === 0 && !isFiltered(data.filters)}
  <EmptyState
    message={data.selectedAccount
      ? `No transactions in ${data.selectedAccount.name} yet.`
      : 'No transactions yet. Add your first one.'}
  >
    <Button onclick={() => openNewTransaction()}>Add transaction</Button>
  </EmptyState>
{:else}
  <TransactionFilters filters={data.filters} categories={data.categories} />
{/if}

<!-- The details are beside the list when there is room, else they float over its corner. -->
<div class="flex flex-col gap-4 xl:flex-row xl:items-start">
  <div class="flex min-w-0 flex-1 flex-col gap-4">
    {#if data.transactions.total > 0}
      <TransactionTable
        transactions={data.transactions.items}
        accounts={data.accounts}
        categories={data.categories}
        filters={data.filters}
        showsAccount={!data.selectedAccount}
        {selected}
        onedit={(transaction) => (edited = transaction)}
        ondelete={(transaction) => (deleted = transaction)}
      >
        {#snippet footer()}
          <Pagination
            page={data.filters.page}
            pageSize={PAGE_SIZE}
            total={data.transactions.total}
            href={(page) => listHref({ ...data.filters, page })}
          />
        {/snippet}
      </TransactionTable>
    {:else if isFiltered(data.filters)}
      <EmptyState message="No transactions match these filters." />
    {/if}
  </div>

  {#if selectedRows.length > 0}
    <div
      class="fixed right-3 bottom-3 z-10 max-h-[60dvh] w-[min(20rem,calc(100%-1.5rem))] overflow-y-auto rounded-xl shadow-2xl xl:sticky xl:top-4 xl:right-auto xl:bottom-auto xl:max-h-[calc(100dvh-2rem)] xl:w-80 xl:shrink-0 xl:shadow-none"
    >
      <SelectionPanel
        transactions={selectedRows}
        accounts={data.accounts}
        categories={data.categories}
        onedit={(transaction) => (edited = transaction)}
        ondelete={(transaction) => (deleted = transaction)}
        onclear={() => selected.clear()}
      />
    </div>
  {/if}
</div>

{#if edited}
  <TransactionDialog
    transaction={edited}
    accounts={data.accounts}
    categories={data.categories}
    onsaved={refreshAll}
    onclose={() => (edited = undefined)}
  />
{/if}

{#if deleted}
  {const transaction = $derived(deleted)}
  <ConfirmDialog
    title="Delete transaction?"
    message={describe(transaction)}
    onconfirm={async () => {
      await deleteTransaction(transaction.id);
      await refreshAll();
    }}
    onclose={() => (deleted = undefined)}
  />
{/if}
