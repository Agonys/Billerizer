<!-- The browser's own select, styled like Input. -->
<script lang="ts">
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import { cn } from '#lib/shared/utils.ts';

  let { value = $bindable(), class: className, children, ...rest }: HTMLSelectAttributes = $props();
</script>

<select
  bind:value
  class={cn(
    'bg-input border-transparent focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border px-2 text-base outline-none focus-visible:ring-3 md:text-sm',
    className,
  )}
  {...rest}
>
  {@render children?.()}
</select>
