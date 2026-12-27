<!-- The accounts in the sidebar with their balances. Choosing one shows only that one. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Plus from '@lucide/svelte/icons/plus';
  import { formatMoney } from '#lib/shared/money.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import { findSelectedAccount, selectAccount } from './selection.svelte.ts';

  interface Props {
    accounts: Schemas['AccountResponse'][];
    /** Current balances of the accounts, and their sum for each currency. */
    summary: Schemas['SummaryResponse'];
    /** Lets the page show the newly chosen account. */
    onchange: () => void;
    onadd: () => void;
  }

  let { accounts, summary, onchange, onadd }: Props = $props();

  const selectedId = $derived(findSelectedAccount(accounts)?.id ?? '');
  const balances = $derived(new Map(summary.accounts.map(({ id, balance }) => [id, balance])));

  function choose(id: string) {
    selectAccount(id);
    onchange();
  }

  const ITEM =
    'text-muted-foreground hover:bg-muted aria-pressed:bg-muted aria-pressed:text-foreground flex shrink-0 items-start justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm';
</script>

<section class="flex flex-col gap-1" aria-label="Accounts">
  <div class="flex items-center justify-between pl-3">
    <h2 class="text-muted-foreground text-xs tracking-widest uppercase">Accounts</h2>
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="New account"
      title="New account"
      onclick={onadd}
    >
      <Plus />
    </Button>
  </div>

  <!-- Side by side on a narrow window, so that they don’t push the page far down. -->
  <div class="flex items-start gap-1 overflow-x-auto md:flex-col md:items-stretch">
    <button type="button" class={ITEM} aria-pressed={selectedId === ''} onclick={() => choose('')}>
      <span class="min-w-0 truncate">All accounts</span>
      <!-- One total per currency: different currencies are never added up. -->
      <span class="shrink-0 text-right text-xs leading-5 tabular-nums">
        {#each summary.currencies as { currency, balance } (currency)}
          <span class="block">{formatMoney(balance, currency)}</span>
        {/each}
      </span>
    </button>

    {#each accounts as { id, name, currency } (id)}
      {const balance = $derived(balances.get(id))}
      <button
        type="button"
        class={ITEM}
        aria-pressed={selectedId === id}
        onclick={() => choose(id)}
      >
        <span class="min-w-0 truncate" title={name}>{name}</span>
        {#if balance !== undefined}
          <span class="shrink-0 text-xs leading-5 tabular-nums">
            {formatMoney(balance, currency)}
          </span>
        {/if}
      </button>
    {/each}
  </div>
</section>
