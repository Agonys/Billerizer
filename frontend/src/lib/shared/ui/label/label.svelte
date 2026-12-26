<script lang="ts">
  import { cn } from '#lib/shared/utils.ts';
  import type { HTMLLabelAttributes } from 'svelte/elements';

  let { class: className, children, ...restProps }: HTMLLabelAttributes = $props();
</script>

<!-- svelte-ignore a11y_label_has_associated_control (the caller passes `for`) -->
<label
  data-slot="label"
  class={cn('flex items-center gap-2 text-sm leading-none font-medium select-none', className)}
  {...restProps}
>
  {@render children?.()}
</label>
