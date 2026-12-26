<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { goto } from '$app/navigation';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import { Input } from '#lib/shared/ui/input/index.ts';
  import SearchInput from '#lib/shared/ui/search-input/search-input.svelte';
  import Select from '#lib/shared/ui/select/select.svelte';
  import { DEFAULT_FILTERS, type Filters, isFiltered, listHref } from './filters.ts';

  interface Props {
    filters: Filters;
    categories: Schemas['CategoryResponse'][];
  }

  let { filters, categories }: Props = $props();

  /** A changed filter starts again at the first page. */
  async function change(changes: Partial<Filters>) {
    const href = listHref({ ...filters, ...changes, page: 1 });
    // Keeps the focus in the field being used.
    await goto(href, { replace: true, reset: false });
  }

  const clearHref = $derived(
    listHref({ ...DEFAULT_FILTERS, sort: filters.sort, order: filters.order }),
  );
</script>

<div class="flex flex-wrap items-center gap-2">
  <SearchInput
    class="w-60"
    label="Search title or description"
    value={filters.search}
    onsearch={(search) => change({ search })}
  />
  <label class="text-muted-foreground flex items-center gap-1.5 text-sm">
    From
    <Input
      type="date"
      class="w-36"
      value={filters.from}
      onchange={(event) => change({ from: event.currentTarget.value })}
    />
  </label>
  <label class="text-muted-foreground flex items-center gap-1.5 text-sm">
    To
    <Input
      type="date"
      class="w-36"
      value={filters.to}
      onchange={(event) => change({ to: event.currentTarget.value })}
    />
  </label>
  <Select
    class="w-40"
    aria-label="Category"
    value={filters.categoryId}
    onchange={(event) => change({ categoryId: event.currentTarget.value })}
  >
    <option value="">All categories</option>
    {#each categories as category (category.id)}
      <option value={category.id}>{category.name}</option>
    {/each}
  </Select>
  <Select
    class="w-44"
    aria-label="Direction"
    value={filters.direction}
    onchange={(event) => change({ direction: event.currentTarget.value as Filters['direction'] })}
  >
    <option value="">Money in and out</option>
    <option value="in">+ Money in</option>
    <option value="out">− Money out</option>
  </Select>
  {#if isFiltered(filters)}
    <Button variant="ghost" href={clearHref}>Clear filters</Button>
  {/if}
</div>
