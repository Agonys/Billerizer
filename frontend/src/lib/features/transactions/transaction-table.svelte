<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash from '@lucide/svelte/icons/trash';
  import type { Snippet } from 'svelte';
  import type { SvelteSet } from 'svelte/reactivity';
  import { formatDate } from '#lib/shared/dates.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import Card from '#lib/shared/ui/card/card.svelte';
  import CategoryDot from '#lib/shared/ui/category-dot/category-dot.svelte';
  import Money from '#lib/shared/ui/money/money.svelte';
  import type { Filters } from './filters.ts';
  import SortHeader from './sort-header.svelte';

  interface Props {
    transactions: Schemas['TransactionResponse'][];
    accounts: Schemas['AccountResponse'][];
    categories: Schemas['CategoryResponse'][];
    filters: Filters;
    /** Not needed while looking at a single account. */
    showsAccount: boolean;
    /** Ids of the selected rows. */
    selected: SvelteSet<string>;
    /** Below the rows, inside the card. */
    footer: Snippet;
    onedit: (transaction: Schemas['TransactionResponse']) => void;
    ondelete: (transaction: Schemas['TransactionResponse']) => void;
  }

  let {
    transactions,
    accounts,
    categories,
    filters,
    showsAccount,
    selected,
    footer,
    onedit,
    ondelete,
  }: Props = $props();

  const selectedCount = $derived(transactions.filter(({ id }) => selected.has(id)).length);

  const accountsById = $derived(new Map(accounts.map((account) => [account.id, account])));
  const categoriesById = $derived(new Map(categories.map((category) => [category.id, category])));

  function toggle(id: string) {
    if (!selected.delete(id)) selected.add(id);
  }

  function toggleAll() {
    const isFull = selectedCount === transactions.length;
    for (const { id } of transactions) {
      if (isFull) selected.delete(id);
      else selected.add(id);
    }
  }

  // Clicking a row selects it too, unless the click was meant for something inside the row.
  function clickRow(event: MouseEvent, id: string) {
    if (event.target instanceof Element && event.target.closest('button, input, a')) return;
    toggle(id);
  }
</script>

<!-- relative keeps the hidden "Actions" title from widening the page. -->
<Card>
  <div class="relative overflow-x-auto">
    <table class="w-full min-w-[48rem] text-sm">
      <thead class="text-muted-foreground border-b text-left text-xs">
        <tr>
          <th class="w-10 py-3 pl-4">
            <input
              type="checkbox"
              class="accent-primary block size-4"
              aria-label="Select all on this page"
              checked={selectedCount === transactions.length}
              indeterminate={selectedCount > 0 && selectedCount < transactions.length}
              onchange={toggleAll}
            />
          </th>
          <SortHeader {filters} sort="bookedOn" label="Date" class="w-32" />
          <th class="px-3 py-2 font-medium">Title</th>
          <th class="px-3 py-2 font-medium">Category</th>
          {#if showsAccount}
            <th class="px-3 py-2 font-medium">Account</th>
          {/if}
          <SortHeader {filters} sort="amount" label="Amount" class="text-right" />
          <th class="w-20"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody class="divide-y">
        {#each transactions as transaction (transaction.id)}
          {const account = $derived(accountsById.get(transaction.accountId))}
          {const category = $derived(categoriesById.get(transaction.categoryId ?? ''))}
          <tr
            class={['group', selected.has(transaction.id) ? 'bg-primary/15' : 'hover:bg-muted']}
            onclick={(event) => clickRow(event, transaction.id)}
          >
            <td class="py-2.5 pl-4">
              <input
                type="checkbox"
                class="accent-primary block size-4"
                aria-label="Select {transaction.title}"
                checked={selected.has(transaction.id)}
                onchange={() => toggle(transaction.id)}
              />
            </td>
            <td class="text-muted-foreground px-3 py-2.5 whitespace-nowrap">
              {formatDate(transaction.bookedOn)}
            </td>
            <!-- max-w-0 lets the column shrink, so that long texts are cut off. -->
            <td class="w-full max-w-0 px-3 py-2.5">
              <p class="truncate" title={transaction.title}>{transaction.title}</p>
              {#if transaction.description}
                <p class="text-muted-foreground truncate text-xs" title={transaction.description}>
                  {transaction.description}
                </p>
              {/if}
            </td>
            <td class="px-3 py-2.5">
              {#if category}
                <span class="flex items-center gap-2 whitespace-nowrap">
                  <CategoryDot color={category.color} />
                  <span class="max-w-40 truncate">{category.name}</span>
                </span>
              {:else}
                <span class="text-muted-foreground">—</span>
              {/if}
            </td>
            {#if showsAccount}
              <td class="text-muted-foreground px-3 py-2.5 whitespace-nowrap">{account?.name}</td>
            {/if}
            <td class="px-3 py-2.5 text-right">
              {#if account}
                <Money amount={transaction.amount} currency={account.currency} />
              {/if}
            </td>
            <!-- With a mouse the buttons show on the row under it; the keyboard reveals them too. -->
            <td
              class="px-2 py-1.5 text-right whitespace-nowrap pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
            >
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Edit {transaction.title}"
                title="Edit"
                onclick={() => onedit(transaction)}
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Delete {transaction.title}"
                title="Delete"
                onclick={() => ondelete(transaction)}
              >
                <Trash />
              </Button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class="border-t px-4 py-3">{@render footer()}</div>
</Card>
