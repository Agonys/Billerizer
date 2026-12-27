<!-- How the spending of a time divides up between the categories, as a donut. -->
<script lang="ts">
  import { formatDays } from '#lib/shared/dates.ts';
  import { formatMoney, formatPercent, withoutSign } from '#lib/shared/money.ts';
  import { createResource } from '#lib/shared/resource.svelte.ts';
  import Card from '#lib/shared/ui/card/card.svelte';
  import Segmented from '#lib/shared/ui/segmented/segmented.svelte';
  import WidgetStatus from '#lib/shared/ui/widget-status/widget-status.svelte';
  import { loadCategoryDistribution, type Range, rangeOptions } from './api.ts';
  import { describeCategory } from './categories.ts';
  import { size } from './chart.ts';

  interface Props {
    currency: string;
    accountId?: string;
    /** Loads again when this changes. */
    version: unknown;
  }

  let { currency, accountId, version }: Props = $props();

  const RANGES = rangeOptions(['month', '1m', '3m', '1y', 'all']);
  // Of the 100 units around the ring.
  const GAP = 0.6;
  const RADIUS = 40;

  let range = $state<Range>('1m');
  let active = $state<string>();

  const resource = createResource(() => {
    void version;
    return loadCategoryDistribution(range, accountId);
  });
  const spending = $derived(resource.data?.currencies.find((item) => item.currency === currency));

  const slices = $derived.by(() => {
    if (!spending) return [];
    let start = 0;
    return spending.categories.map((category) => {
      const share = (size(category.amount) / size(spending.total)) * 100;
      const middle = ((start + share / 2) / 100) * 2 * Math.PI - Math.PI / 2;
      const slice = {
        ...category,
        look: describeCategory(category),
        percentText: formatPercent(category.percent),
        share,
        start,
        x: 50 + RADIUS * Math.cos(middle),
        y: 50 + RADIUS * Math.sin(middle),
      };
      start += share;
      return slice;
    });
  });
  const hovered = $derived(slices.find(({ key }) => key === active));

  const money = (amount: string) => formatMoney(withoutSign(amount), currency);
</script>

<Card class="@container/card flex h-full flex-col gap-3 overflow-auto p-5">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 class="font-bold">Spending distribution</h2>
    <Segmented label="Range" options={RANGES} bind:value={range} />
  </div>

  <WidgetStatus
    {resource}
    class="flex min-h-56 flex-1 flex-col gap-3 @lg/card:flex-row @lg/card:items-stretch"
  >
    {#if !spending || !resource.data}
      <p class="text-muted-foreground flex flex-1 items-center justify-center text-sm">
        No spending in {currency} in this time.
      </p>
    {:else}
      <!-- The donut is as big as the room allows, up to its largest size. -->
      <div class="@container-size relative min-h-36 flex-[1_1_15rem] @lg/card:flex-1">
        <div class="flex size-full items-center justify-center">
          <div class="@container relative size-[min(100cqw,100cqh,15rem)]">
            <svg viewBox="0 0 100 100" class="size-full" aria-hidden="true">
              {#each slices as slice (slice.key)}
                <circle
                  class={[
                    'fill-none transition-opacity',
                    slice.look.stroke,
                    active && active !== slice.key && 'opacity-40',
                  ]}
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  stroke-width="16"
                  pathLength="100"
                  stroke-dasharray="{Math.max(0, slice.share - GAP)} 100"
                  stroke-dashoffset={-slice.start}
                  transform="rotate(-90 50 50)"
                  role="presentation"
                  onpointerenter={() => (active = slice.key)}
                  onpointerleave={() => (active = undefined)}
                />
              {/each}
              {#each slices as slice (slice.key)}
                {#if slice.share >= 10}
                  <text
                    class="fill-background pointer-events-none text-[4.5px] font-bold @max-[11rem]:hidden"
                    x={slice.x}
                    y={slice.y}
                    text-anchor="middle"
                    dominant-baseline="central"
                  >
                    {slice.percentText}
                  </text>
                {/if}
              {/each}
            </svg>
            <div
              class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
            >
              <span class="text-muted-foreground text-xs">
                {formatDays(resource.data.from, resource.data.to)}
              </span>
              <span class="text-[max(0.75rem,7.5cqw)] font-bold tabular-nums">
                {money(spending.total)}
              </span>
            </div>
          </div>
        </div>
        {#if hovered}
          <div
            class="bg-muted border-muted-foreground/40 pointer-events-none absolute top-0 left-0 rounded-lg border px-3 py-2 text-xs shadow-xl"
            role="tooltip"
          >
            <p class="font-bold">{hovered.look.label} · {hovered.percentText}</p>
            <p class="text-muted-foreground tabular-nums">{money(hovered.amount)}</p>
          </div>
        {/if}
      </div>

      <ul
        class="flex max-h-48 min-h-20 shrink flex-col overflow-y-auto @lg/card:max-h-full @lg/card:flex-1 @lg/card:self-center"
      >
        {#each slices as slice (slice.key)}
          <li
            class={[
              'flex items-center gap-2 rounded-md px-2 py-1 text-xs',
              active === slice.key && 'bg-muted',
            ]}
            onpointerenter={() => (active = slice.key)}
            onpointerleave={() => (active = undefined)}
          >
            <span class={['size-2.5 shrink-0 rounded-full', slice.look.fill]}></span>
            <span class="min-w-0 flex-1 truncate">{slice.look.label}</span>
            <span class="text-muted-foreground hidden w-10 text-right tabular-nums @3xs/card:block">
              {slice.percentText}
            </span>
            <span class="min-w-20 text-right tabular-nums">{money(slice.amount)}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </WidgetStatus>
</Card>
