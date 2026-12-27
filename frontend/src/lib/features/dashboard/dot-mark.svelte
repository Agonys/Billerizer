<!-- One dot of the calendar. -->
<script lang="ts">
  import type { Dot } from './dots.ts';

  interface Props {
    dot: Dot;
    /** On the chosen day, which is filled with the accent. */
    isOnPrimary?: boolean;
  }

  let { dot, isOnPrimary = false }: Props = $props();
</script>

<span
  class={[
    'size-1.5 shrink-0 rounded-full',
    dot.isRing && 'size-2 border-[1.5px]',
    !isOnPrimary && dot.fill,
    isOnPrimary && (dot.isRing ? 'border-primary-foreground' : 'bg-primary-foreground'),
  ]}
></span>
