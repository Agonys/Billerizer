<script lang="ts">
  import { cn } from '#lib/shared/utils.ts';

  interface Props {
    name: string;
    url: string | null;
    class?: string;
  }

  let { name, url, class: className }: Props = $props();

  // Remembers the address rather than a flag, so a new picture is tried again.
  let brokenUrl = $state<string | null>(null);

  const initial = $derived(Array.from(name)[0]?.toUpperCase());
</script>

<span
  class={cn(
    'bg-muted flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-medium',
    className,
  )}
  aria-hidden="true"
>
  {#if url && url !== brokenUrl}
    <!-- Google refuses some picture requests that name the referring page. -->
    <img
      src={url}
      alt=""
      class="size-full object-cover"
      referrerpolicy="no-referrer"
      onerror={() => (brokenUrl = url)}
    />
  {:else}
    {initial}
  {/if}
</span>
