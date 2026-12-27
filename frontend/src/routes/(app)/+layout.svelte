<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import { goto, refreshAll } from '$app/navigation';
  import { page } from '$app/state';
  import AccountDialog from '#lib/features/accounts/account-dialog.svelte';
  import AccountNav from '#lib/features/accounts/account-nav.svelte';
  import { findSelectedAccount } from '#lib/features/accounts/selection.svelte.ts';
  import UserMenu from '#lib/features/auth/user-menu.svelte';
  import AppShell from '#lib/features/shell/app-shell.svelte';
  import {
    newTransaction,
    openNewTransaction,
  } from '#lib/features/transactions/new-transaction.svelte.ts';
  import TransactionDialog from '#lib/features/transactions/transaction-dialog.svelte';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import type { LayoutProps } from './$types';

  let { data, children }: LayoutProps = $props();

  let isAddingAccount = $state(false);

  // The dashboard and the list depend on the account. The list starts again at the first page.
  async function showAccount() {
    if (page.url.pathname !== '/' && page.url.pathname !== '/transactions') return;

    const url = new URL(page.url.href);
    url.searchParams.delete('page');
    await goto(url, { replace: true, reset: false, refreshAll: true });
  }
</script>

<AppShell {children}>
  {#snippet action()}
    <Button size="lg" class="h-10 w-full" onclick={() => openNewTransaction()}>
      <Plus /> Add transaction
    </Button>
  {/snippet}
  {#snippet accounts()}
    <AccountNav
      accounts={data.accounts}
      summary={data.summary}
      onchange={showAccount}
      onadd={() => (isAddingAccount = true)}
    />
  {/snippet}
  {#snippet user()}
    <UserMenu user={data.user} />
  {/snippet}
</AppShell>

{#if newTransaction.isOpen}
  <TransactionDialog
    accounts={data.accounts}
    categories={data.categories}
    accountId={findSelectedAccount(data.accounts)?.id}
    bookedOn={newTransaction.bookedOn}
    onsaved={refreshAll}
    onclose={() => (newTransaction.isOpen = false)}
  />
{/if}

{#if isAddingAccount}
  <AccountDialog onsaved={refreshAll} onclose={() => (isAddingAccount = false)} />
{/if}
