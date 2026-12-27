<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Pause from '@lucide/svelte/icons/pause';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Play from '@lucide/svelte/icons/play';
  import Trash from '@lucide/svelte/icons/trash';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import CategoryDot from '#lib/shared/ui/category-dot/category-dot.svelte';
  import Money from '#lib/shared/ui/money/money.svelte';

  type Payment = Schemas['RecurringPaymentResponse'];

  interface Props {
    payments: Payment[];
    categories: Schemas['CategoryResponse'][];
    ontoggle: (payment: Payment) => void;
    onedit: (payment: Payment) => void;
    ondelete: (payment: Payment) => void;
  }

  let { payments, categories, ontoggle, onedit, ondelete }: Props = $props();
</script>

<ul class="bg-card max-w-2xl divide-y rounded-xl">
  {#each payments as payment (payment.id)}
    {const category = $derived(categories.find(({ id }) => id === payment.categoryId))}
    <li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 pr-2 pl-4">
      <div class={['flex min-w-40 flex-1 items-center gap-3', !payment.isActive && 'opacity-50']}>
        {#if category}
          <CategoryDot color={category.color} />
        {:else}
          <span class="size-2.5 shrink-0 rounded-full bg-neutral-300"></span>
        {/if}
        <div class="min-w-0">
          <p class="truncate text-sm">{payment.name}</p>
          <p class="text-muted-foreground truncate text-xs">
            Day {payment.dayOfMonth} · {category?.name ?? 'Uncategorised'}
            {#if !payment.isActive}· Inactive{/if}
          </p>
        </div>
      </div>
      <div class={['ml-auto text-sm', !payment.isActive && 'opacity-50']}>
        <Money amount={payment.expectedAmount} currency={payment.currency} />
      </div>
      <div class="flex">
        <Button
          variant="ghost"
          size="icon"
          aria-label="{payment.isActive ? 'Deactivate' : 'Activate'} {payment.name}"
          title={payment.isActive ? 'Deactivate' : 'Activate'}
          onclick={() => ontoggle(payment)}
        >
          {#if payment.isActive}<Pause />{:else}<Play />{/if}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Edit {payment.name}"
          title="Edit"
          onclick={() => onedit(payment)}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete {payment.name}"
          title="Delete"
          onclick={() => ondelete(payment)}
        >
          <Trash />
        </Button>
      </div>
    </li>
  {/each}
</ul>
