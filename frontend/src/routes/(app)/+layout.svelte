<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import AccountSwitcher from '#lib/features/accounts/account-switcher.svelte';
  import UserMenu from '#lib/features/auth/user-menu.svelte';
  import AppShell from '#lib/features/shell/app-shell.svelte';
  import type { LayoutProps } from './$types';

  let { data, children }: LayoutProps = $props();

  // Only the list of transactions depends on the account. It starts again at the first page.
  async function showAccount() {
    if (page.url.pathname !== '/') return;

    const url = new URL(page.url.href);
    url.searchParams.delete('page');
    await goto(url, { replace: true, reset: false, refreshAll: true });
  }
</script>

<AppShell {children}>
  {#snippet switcher()}
    <AccountSwitcher accounts={data.accounts} onchange={showAccount} />
  {/snippet}
  {#snippet account()}
    <UserMenu user={data.user} />
  {/snippet}
</AppShell>
