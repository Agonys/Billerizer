<!-- A column title that sorts by its column, and turns the order on a second click. -->
<script lang="ts">
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import { type Filters, listHref } from './filters.ts';

  interface Props {
    filters: Filters;
    sort: Filters['sort'];
    label: string;
    class?: string;
  }

  let { filters, sort, label, class: className }: Props = $props();

  const isSorted = $derived(filters.sort === sort);
  const order = $derived(isSorted && filters.order === 'desc' ? 'asc' : 'desc');
  const ariaSort = $derived(filters.order === 'asc' ? 'ascending' : 'descending');
</script>

<th class={['px-3 py-2 font-medium', className]} aria-sort={isSorted ? ariaSort : undefined}>
  <a
    href={listHref({ ...filters, sort, order, page: 1 })}
    data-sveltekit-replacestate
    data-sveltekit-reset="false"
    class={['hover:text-foreground inline-flex items-center gap-1', isSorted && 'text-foreground']}
  >
    {label}
    {#if isSorted}
      {#if filters.order === 'asc'}<ArrowUp class="size-3" />{:else}<ArrowDown
          class="size-3"
        />{/if}
    {/if}
  </a>
</th>
