<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { refreshAll } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import AccountDialog from '#lib/features/accounts/account-dialog.svelte';
  import { selectAccount } from '#lib/features/accounts/selection.svelte.ts';
  import { PAGE_SIZE, undoImport } from '#lib/features/imports/api.ts';
  import ImportForm from '#lib/features/imports/import-form.svelte';
  import ImportGuide from '#lib/features/imports/import-guide.svelte';
  import ImportHistory from '#lib/features/imports/import-history.svelte';
  import ImportResult from '#lib/features/imports/import-result.svelte';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import ConfirmDialog from '#lib/shared/ui/confirm-dialog/confirm-dialog.svelte';
  import EmptyState from '#lib/shared/ui/empty-state/empty-state.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
  import Pagination from '#lib/shared/ui/pagination/pagination.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  let accountId = $state('');
  let isAddingAccount = $state(false);
  let result = $state<Schemas['ImportResponse']>();
  let undone = $state<Schemas['ImportResponse']>();

  const accountName = (id: string) =>
    data.accounts.find((account) => account.id === id)?.name ?? 'the account';

  function describe({ accountId, fileName, importedCount }: Schemas['ImportResponse']) {
    const added = importedCount === 1 ? '1 transaction' : `${importedCount} transactions`;
    return `“${fileName}” added ${added} to ${accountName(accountId)}. Undoing deletes them, with any changes you made to them. The account stays.`;
  }
</script>

<PageHeader title="Import" />

<ImportGuide />

<ImportForm
  accounts={data.accounts}
  bind:accountId
  oncreateaccount={() => (isAddingAccount = true)}
  onstart={() => (result = undefined)}
  onimported={async (imported) => {
    await refreshAll();
    result = imported;
  }}
/>

{#if result}
  {const imported = $derived(result)}
  <ImportResult result={imported} accountName={accountName(imported.accountId)}>
    <Button
      variant="outline"
      href="/transactions"
      onclick={() => selectAccount(imported.accountId)}
    >
      See transactions
    </Button>
  </ImportResult>
{/if}

<h2 class="mt-2 text-base font-semibold">Past imports</h2>
{#if data.imports.total === 0}
  <div class="max-w-2xl">
    <EmptyState message="Nothing imported yet." />
  </div>
{:else}
  <ImportHistory
    imports={data.imports.items}
    accounts={data.accounts}
    onundo={(batch) => (undone = batch)}
  />
  {#if data.imports.total > PAGE_SIZE}
    <div class="max-w-2xl">
      <Pagination
        page={data.page}
        pageSize={PAGE_SIZE}
        total={data.imports.total}
        href={(page) => `/import?page=${page}`}
      />
    </div>
  {/if}
{/if}

{#if isAddingAccount}
  <AccountDialog
    balanceHint="For an import, keep today’s date and enter the balance your bank shows now. Older transactions move the start back, and that balance stays."
    onsaved={refreshAll}
    oncreated={(account) => (accountId = account.id)}
    onclose={() => (isAddingAccount = false)}
  />
{/if}

{#if undone}
  {const batch = $derived(undone)}
  <ConfirmDialog
    title="Undo this import?"
    message={describe(batch)}
    confirmLabel="Undo import"
    onconfirm={async () => {
      await undoImport(batch.id);
      if (result?.id === batch.id) result = undefined;
      await refreshAll();
      toast.success('Import undone');
    }}
    onclose={() => (undone = undefined)}
  />
{/if}
