<!-- One figure with what it is compared with and how it went over time. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Card from '#lib/shared/ui/card/card.svelte';
  import Sparkline from './sparkline.svelte';

  interface Props {
    title: string;
    value: string;
    valueClass?: string;
    note: Snippet;
    /** The last twelve months. Undefined while they load or if they could not. */
    history?: number[];
    historyClass?: string;
    /** Takes the place of the line, for a figure without a history. */
    footer?: Snippet;
    isFromZero?: boolean;
  }

  let {
    title,
    value,
    valueClass,
    note,
    history,
    historyClass = '',
    footer,
    isFromZero = false,
  }: Props = $props();
</script>

<Card class="@container flex min-h-0 flex-col gap-1 overflow-hidden p-3 @6xl/stats:p-5">
  <h2 class="text-muted-foreground text-sm">{title}</h2>
  <p class={['text-[clamp(1rem,11cqw,1.5rem)] font-bold break-words tabular-nums', valueClass]}>
    {value}
  </p>
  <p class="text-muted-foreground text-xs">{@render note()}</p>
  {#if footer}
    <div class="mt-auto pt-2 text-sm">{@render footer()}</div>
  {:else}
    <Sparkline
      values={history ?? []}
      label="{title}, last twelve months"
      class={[
        'mt-2 min-h-0 grow basis-8 [@container_widget_(height<9.5rem)]:hidden',
        historyClass,
      ].join(' ')}
      {isFromZero}
    />
  {/if}
</Card>
