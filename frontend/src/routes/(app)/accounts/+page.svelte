<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Plus from '@lucide/svelte/icons/plus';
  import { refreshAll } from '$app/navigation';
  import AccountDialog from '#lib/features/accounts/account-dialog.svelte';
  import AccountList from '#lib/features/accounts/account-list.svelte';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import EmptyState from '#lib/shared/ui/empty-state/empty-state.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  let isAdding = $state(false);
  let edited = $state<Schemas['AccountResponse']>();
</script>

<PageHeader title="Accounts">
  {#snippet actions()}
    <Button onclick={() => (isAdding = true)}><Plus /> New account</Button>
  {/snippet}
</PageHeader>

{#if data.accounts.length === 0}
  <EmptyState
    message="No accounts yet. Create one here, or add a transaction and “Main” comes with it."
  >
    <Button onclick={() => (isAdding = true)}>New account</Button>
  </EmptyState>
{:else}
  <AccountList accounts={data.accounts} onedit={(account) => (edited = account)} />
{/if}

{#if isAdding || edited}
  <AccountDialog
    account={edited}
    onsaved={refreshAll}
    onclose={() => {
      isAdding = false;
      edited = undefined;
    }}
  />
{/if}
