<!-- The newest transactions, all of them or only money in or out. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import ArrowDownLeft from '@lucide/svelte/icons/arrow-down-left';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import { formatDay } from '#lib/shared/dates.ts';
  import { createResource } from '#lib/shared/resource.svelte.ts';
  import Card from '#lib/shared/ui/card/card.svelte';
  import Money from '#lib/shared/ui/money/money.svelte';
  import Segmented from '#lib/shared/ui/segmented/segmented.svelte';
  import WidgetStatus from '#lib/shared/ui/widget-status/widget-status.svelte';
  import { listLatest } from './api.ts';
  import { dotOf } from './dots.ts';

  interface Props {
    accounts: Schemas['AccountResponse'][];
    categories: Schemas['CategoryResponse'][];
    accountId?: string;
    /** Where the whole list is. */
    allHref: string;
    /** Loads again when this changes. */
    version: unknown;
  }

  let { accounts, categories, accountId, allHref, version }: Props = $props();

  const DIRECTIONS = [
    { value: '', label: 'All' },
    { value: 'in', label: 'In +' },
    { value: 'out', label: 'Out −' },
  ] as const;

  // More than fit at first: a taller widget shows more, and the list scrolls.
  const COUNT = 15;

  let direction = $state<(typeof DIRECTIONS)[number]['value']>('');

  const resource = createResource(() => {
    void version;
    return listLatest({ accountId, direction: direction || undefined }, COUNT);
  });
</script>

<Card class="@container flex h-full flex-col gap-3 overflow-hidden p-5">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 class="font-bold">Recent</h2>
    <Segmented label="Direction" options={DIRECTIONS} bind:value={direction} />
  </div>

  <WidgetStatus {resource} class="min-h-24 grow basis-64 overflow-y-auto">
    <ul class="flex flex-col gap-1">
      {#each resource.data ?? [] as transaction (transaction.id)}
        {const account = $derived(accounts.find(({ id }) => id === transaction.accountId))}
        {const dot = $derived(dotOf(transaction, categories))}
        {const isIn = $derived(!transaction.amount.startsWith('-'))}
        <li class="flex items-center gap-3 py-1">
          <span
            class="bg-muted relative hidden size-9 shrink-0 items-center justify-center rounded-lg @[14rem]:flex"
          >
            <span class={['absolute inset-0 rounded-lg opacity-15', dot.fill]}></span>
            {#if isIn}
              <ArrowDownLeft class="text-money-in size-4" />
            {:else}
              <ArrowUpRight class="size-4" />
            {/if}
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm">{transaction.title}</p>
            <p class="text-muted-foreground truncate text-xs">{dot.label} · {account?.name}</p>
          </div>
          <div class="text-right text-sm">
            {#if account}
              <Money amount={transaction.amount} currency={account.currency} />
            {/if}
            <p class="text-muted-foreground text-xs">{formatDay(transaction.bookedOn)}</p>
          </div>
        </li>
      {:else}
        <li class="text-muted-foreground py-6 text-center text-sm">No transactions here yet.</li>
      {/each}
    </ul>
  </WidgetStatus>

  <a href={allHref} class="text-primary self-center text-sm hover:underline">
    View all transactions
  </a>
</Card>
