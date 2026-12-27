<!-- A surface that holds one thing. It has no padding of its own. -->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '#lib/shared/utils.ts';

  let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div class={cn('bg-card min-w-0 rounded-xl', className)} {...rest}>
  {@render children?.()}
</div>
