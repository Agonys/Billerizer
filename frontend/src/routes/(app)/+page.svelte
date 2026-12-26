<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Plus from '@lucide/svelte/icons/plus';
  import { refreshAll } from '$app/navigation';
  import { deleteTransaction } from '#lib/features/transactions/api.ts';
  import { isFiltered, listHref, PAGE_SIZE } from '#lib/features/transactions/filters.ts';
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

  let isAdding = $state(false);
  let edited = $state<Schemas['TransactionResponse']>();
  let deleted = $state<Schemas['TransactionResponse']>();

  function describe({ accountId, amount, bookedOn, title }: Schemas['TransactionResponse']) {
    const currency = data.accounts.find((account) => account.id === accountId)?.currency;
    const money = currency ? formatMoney(amount, currency, { isSigned: true }) : amount;
    return `“${title}”, ${money} on ${formatDate(bookedOn)}. This can’t be undone.`;
  }
</script>

<PageHeader title="Transactions">
  {#snippet actions()}
    <Button onclick={() => (isAdding = true)}><Plus /> Add transaction</Button>
  {/snippet}
</PageHeader>

{#if data.transactions.total === 0 && !isFiltered(data.filters)}
  <EmptyState
    message={data.selectedAccount
      ? `No transactions in ${data.selectedAccount.name} yet.`
      : 'No transactions yet. Add your first one.'}
  >
    <Button onclick={() => (isAdding = true)}>Add transaction</Button>
  </EmptyState>
{:else}
  <TransactionFilters filters={data.filters} categories={data.categories} />

  {#if data.transactions.total === 0}
    <EmptyState message="No transactions match these filters." />
  {:else}
    <TransactionTable
      transactions={data.transactions.items}
      accounts={data.accounts}
      categories={data.categories}
      filters={data.filters}
      showsAccount={!data.selectedAccount}
      onedit={(transaction) => (edited = transaction)}
      ondelete={(transaction) => (deleted = transaction)}
    />
    <Pagination
      page={data.filters.page}
      pageSize={PAGE_SIZE}
      total={data.transactions.total}
      href={(page) => listHref({ ...data.filters, page })}
    />
  {/if}
{/if}

{#if isAdding || edited}
  <TransactionDialog
    transaction={edited}
    accounts={data.accounts}
    categories={data.categories}
    accountId={data.selectedAccount?.id}
    onsaved={refreshAll}
    onclose={() => {
      isAdding = false;
      edited = undefined;
    }}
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
