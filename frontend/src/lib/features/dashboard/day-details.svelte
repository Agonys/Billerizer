<!-- What happened on one day. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { formatPart } from '#lib/shared/dates.ts';
  import Money from '#lib/shared/ui/money/money.svelte';
  import { dotOf } from './dots.ts';

  interface Props {
    date: string;
    transactions: Schemas['TransactionResponse'][];
    /** What the day came to, one for each currency: they are never added up together. */
    totals: Schemas['DayTotalResponse'][];
    accounts: Schemas['AccountResponse'][];
    categories: Schemas['CategoryResponse'][];
  }

  let { date, transactions, totals, accounts, categories }: Props = $props();

  const accountsById = $derived(new Map(accounts.map((account) => [account.id, account])));
</script>

<div class="flex flex-col gap-2 border-t pt-3">
  <div class="flex items-start justify-between gap-3">
    <h3 class="text-sm font-bold">
      {formatPart(date, { weekday: 'long', day: 'numeric', month: 'short' })}
    </h3>
    <div class="flex flex-col items-end text-sm">
      {#each totals as { currency, net } (currency)}
        <Money amount={net} {currency} />
      {/each}
    </div>
  </div>

  <ul class="flex max-h-60 flex-col gap-2 overflow-y-auto">
    {#each transactions as transaction (transaction.id)}
      {const account = $derived(accountsById.get(transaction.accountId))}
      {const dot = $derived(dotOf(transaction, categories))}
      <li class="flex items-center gap-2 text-xs">
        <span class={['size-2 shrink-0 rounded-full', dot.fill]}></span>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm">{transaction.title}</p>
          <p class="text-muted-foreground truncate">{dot.label} · {account?.name}</p>
        </div>
        {#if account}
          <Money amount={transaction.amount} currency={account.currency} />
        {/if}
      </li>
    {:else}
      <li class="text-muted-foreground text-xs">No transactions on this day.</li>
    {/each}
  </ul>
</div>
