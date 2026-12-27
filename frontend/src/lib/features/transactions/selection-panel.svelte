<!-- Details of the selected transactions, one card each. It shows no total: the API has none. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash from '@lucide/svelte/icons/trash';
  import X from '@lucide/svelte/icons/x';
  import { formatDate } from '#lib/shared/dates.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import Card from '#lib/shared/ui/card/card.svelte';
  import CategoryDot from '#lib/shared/ui/category-dot/category-dot.svelte';
  import Money from '#lib/shared/ui/money/money.svelte';

  interface Props {
    transactions: Schemas['TransactionResponse'][];
    accounts: Schemas['AccountResponse'][];
    categories: Schemas['CategoryResponse'][];
    onedit: (transaction: Schemas['TransactionResponse']) => void;
    ondelete: (transaction: Schemas['TransactionResponse']) => void;
    onclear: () => void;
  }

  let { transactions, accounts, categories, onedit, ondelete, onclear }: Props = $props();

  const accountsById = $derived(new Map(accounts.map((account) => [account.id, account])));
  const categoriesById = $derived(new Map(categories.map((category) => [category.id, category])));
</script>

<Card class="flex flex-col gap-3 p-4" role="region" aria-label="Selected transactions">
  <div class="flex items-center justify-between">
    <p class="text-muted-foreground text-sm">{transactions.length} selected</p>
    <Button variant="ghost" size="icon-sm" aria-label="Clear selection" onclick={onclear}>
      <X />
    </Button>
  </div>

  {#each transactions as transaction, index (transaction.id)}
    {const account = $derived(accountsById.get(transaction.accountId))}
    {const category = $derived(categoriesById.get(transaction.categoryId ?? ''))}
    <details class="group bg-muted rounded-lg" open={index === 0}>
      <summary class="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
        <span class="min-w-0 flex-1 font-semibold break-words">{transaction.title}</span>
        {#if account}
          <Money amount={transaction.amount} currency={account.currency} />
        {/if}
        <ChevronDown class="text-muted-foreground size-4 shrink-0 group-open:rotate-180" />
      </summary>

      <div class="flex flex-col gap-3 px-3 pb-3 text-sm">
        <dl class="divide-muted-foreground/20 divide-y">
          <div class="flex justify-between gap-3 py-1.5">
            <dt class="text-muted-foreground">Date</dt>
            <dd>{formatDate(transaction.bookedOn)}</dd>
          </div>
          <div class="flex justify-between gap-3 py-1.5">
            <dt class="text-muted-foreground">Category</dt>
            <dd class="flex min-w-0 items-center gap-2">
              {#if category}
                <CategoryDot color={category.color} />
                <span class="truncate">{category.name}</span>
              {:else}
                —
              {/if}
            </dd>
          </div>
          <div class="flex justify-between gap-3 py-1.5">
            <dt class="text-muted-foreground">Account</dt>
            <dd class="min-w-0 truncate">{account?.name}</dd>
          </div>
          <div class="flex justify-between gap-3 py-1.5">
            <dt class="text-muted-foreground">Added by</dt>
            <dd>{transaction.source === 'import' ? 'Import' : 'You'}</dd>
          </div>
        </dl>
        {#if transaction.description}
          <p class="text-muted-foreground break-words">{transaction.description}</p>
        {/if}
        <div class="grid grid-cols-2 gap-2">
          <Button variant="ghost" class="bg-card" onclick={() => onedit(transaction)}>
            <Pencil /> Edit
          </Button>
          <Button variant="destructive" onclick={() => ondelete(transaction)}>
            <Trash /> Delete
          </Button>
        </div>
      </div>
    </details>
  {/each}
</Card>
