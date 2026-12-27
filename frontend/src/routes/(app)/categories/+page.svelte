<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Plus from '@lucide/svelte/icons/plus';
  import { goto, refreshAll } from '$app/navigation';
  import { deleteCategory } from '#lib/features/categories/api.ts';
  import CategoryDialog from '#lib/features/categories/category-dialog.svelte';
  import CategoryList from '#lib/features/categories/category-list.svelte';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import ConfirmDialog from '#lib/shared/ui/confirm-dialog/confirm-dialog.svelte';
  import EmptyState from '#lib/shared/ui/empty-state/empty-state.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
  import SearchInput from '#lib/shared/ui/search-input/search-input.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  let isAdding = $state(false);
  let edited = $state<Schemas['CategoryResponse']>();
  let deleted = $state<Schemas['CategoryResponse']>();

  async function search(text: string) {
    const href = text ? `/categories?${new URLSearchParams({ search: text })}` : '/categories';
    await goto(href, { replace: true, reset: false });
  }
</script>

<PageHeader title="Categories">
  {#snippet actions()}
    <Button onclick={() => (isAdding = true)}><Plus /> New category</Button>
  {/snippet}
</PageHeader>

{#if data.categories.length === 0 && !data.search}
  <EmptyState message="No categories yet. They help you see where the money goes.">
    <Button onclick={() => (isAdding = true)}>New category</Button>
  </EmptyState>
{:else}
  <SearchInput class="max-w-md" label="Search categories" value={data.search} onsearch={search} />

  {#if data.categories.length === 0}
    <EmptyState message="No category matches “{data.search}”." />
  {:else}
    <CategoryList
      categories={data.categories}
      onedit={(category) => (edited = category)}
      ondelete={(category) => (deleted = category)}
    />
  {/if}
{/if}

{#if isAdding || edited}
  <CategoryDialog
    category={edited}
    onsaved={refreshAll}
    onclose={() => {
      isAdding = false;
      edited = undefined;
    }}
  />
{/if}

{#if deleted}
  {const category = $derived(deleted)}
  <ConfirmDialog
    title="Delete category?"
    message="“{category.name}” will be deleted. Its transactions and recurring payments stay, without a category."
    onconfirm={async () => {
      await deleteCategory(category.id);
      await refreshAll();
    }}
    onclose={() => (deleted = undefined)}
  />
{/if}
