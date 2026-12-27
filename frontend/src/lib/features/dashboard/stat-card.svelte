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
    historyClass: string;
    isFromZero?: boolean;
  }

  let {
    title,
    value,
    valueClass,
    note,
    history,
    historyClass,
    isFromZero = false,
  }: Props = $props();
</script>

<Card class="flex flex-col gap-1 p-5">
  <h2 class="text-muted-foreground text-sm">{title}</h2>
  <p class={['text-2xl font-bold break-words tabular-nums', valueClass]}>{value}</p>
  <p class="text-muted-foreground text-xs">{@render note()}</p>
  <Sparkline
    values={history ?? []}
    label="{title}, last twelve months"
    class={['mt-2', historyClass].join(' ')}
    {isFromZero}
  />
</Card>
