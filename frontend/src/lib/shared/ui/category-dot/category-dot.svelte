<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { CATEGORY_COLORS } from '#lib/shared/category-colors.ts';

  let { color }: { color: Schemas['CategoryResponse']['color'] } = $props();
</script>

<span class={['size-2.5 shrink-0 rounded-full', CATEGORY_COLORS[color]]} aria-hidden="true"></span>
