<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash from '@lucide/svelte/icons/trash';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import CategoryDot from '#lib/shared/ui/category-dot/category-dot.svelte';

  interface Props {
    categories: Schemas['CategoryResponse'][];
    onedit: (category: Schemas['CategoryResponse']) => void;
    ondelete: (category: Schemas['CategoryResponse']) => void;
  }

  let { categories, onedit, ondelete }: Props = $props();
</script>

<ul class="bg-card max-w-md divide-y rounded-lg border">
  {#each categories as category (category.id)}
    <li class="flex items-center gap-3 py-1.5 pr-2 pl-4">
      <CategoryDot color={category.color} />
      <span class="min-w-0 flex-1 truncate text-sm">{category.name}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Edit {category.name}"
        title="Edit"
        onclick={() => onedit(category)}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete {category.name}"
        title="Delete"
        onclick={() => ondelete(category)}
      >
        <Trash />
      </Button>
    </li>
  {/each}
</ul>
