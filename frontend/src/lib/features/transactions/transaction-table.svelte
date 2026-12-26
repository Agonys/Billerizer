<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash from '@lucide/svelte/icons/trash';
  import { formatDate } from '#lib/shared/dates.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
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
    onedit: (transaction: Schemas['TransactionResponse']) => void;
    ondelete: (transaction: Schemas['TransactionResponse']) => void;
  }

  let { transactions, accounts, categories, filters, showsAccount, onedit, ondelete }: Props =
    $props();

  const accountsById = $derived(new Map(accounts.map((account) => [account.id, account])));
  const categoriesById = $derived(new Map(categories.map((category) => [category.id, category])));
</script>

<!-- relative keeps the hidden "Actions" title from widening the page. -->
<div class="bg-card relative overflow-x-auto rounded-lg border">
  <table class="w-full min-w-[40rem] text-sm">
    <thead class="text-muted-foreground border-b text-left text-xs">
      <tr>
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
        <tr class="hover:bg-muted/50">
          <td class="text-muted-foreground px-3 py-1.5 whitespace-nowrap">
            {formatDate(transaction.bookedOn)}
          </td>
          <!-- max-w-0 lets the column shrink, so that long texts are cut off. -->
          <td class="w-full max-w-0 px-3 py-1.5">
            <p class="truncate" title={transaction.title}>{transaction.title}</p>
            {#if transaction.description}
              <p class="text-muted-foreground truncate text-xs" title={transaction.description}>
                {transaction.description}
              </p>
            {/if}
          </td>
          <td class="px-3 py-1.5">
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
            <td class="text-muted-foreground px-3 py-1.5 whitespace-nowrap">{account?.name}</td>
          {/if}
          <td class="px-3 py-1.5 text-right">
            {#if account}
              <Money amount={transaction.amount} currency={account.currency} />
            {/if}
          </td>
          <td class="px-2 py-1.5 text-right whitespace-nowrap">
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
