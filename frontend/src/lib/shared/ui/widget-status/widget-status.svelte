<!-- What a widget shows instead of its content while it loads, or when loading failed. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Button } from '#lib/shared/ui/button/index.ts';

  interface Props {
    resource: { isLoading: boolean; hasError: boolean; data: unknown; retry: () => void };
    class?: string;
    children: Snippet;
  }

  let { resource, class: className, children }: Props = $props();
</script>

{#if resource.hasError}
  <div class={['flex flex-col items-center justify-center gap-2', className]} role="alert">
    <p class="text-muted-foreground text-sm">This couldn’t load.</p>
    <Button size="sm" variant="secondary" onclick={resource.retry}>Try again</Button>
  </div>
{:else if resource.data === undefined}
  <div class={['bg-muted/50 animate-pulse rounded-lg', className]} role="status">
    <span class="sr-only">Loading</span>
  </div>
{:else}
  <div class={['transition-opacity', resource.isLoading && 'opacity-60', className]}>
    {@render children()}
  </div>
{/if}
