<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    message: string;
    /** What to do about it. */
    children?: Snippet;
  }

  let { message, children }: Props = $props();
</script>

<div class="flex flex-col items-center gap-3 rounded-lg border border-dashed p-10 text-center">
  <p class="text-muted-foreground text-sm">{message}</p>
  {@render children?.()}
</div>
