<!-- Spending by category, stacked, one bar for each day, week or month of the range. -->
<script lang="ts">
  import { formatMoney, withoutSign } from '#lib/shared/money.ts';
  import { formatDay, formatPart } from '#lib/shared/dates.ts';
  import { createResource } from '#lib/shared/resource.svelte.ts';
  import Card from '#lib/shared/ui/card/card.svelte';
  import Segmented from '#lib/shared/ui/segmented/segmented.svelte';
  import WidgetStatus from '#lib/shared/ui/widget-status/widget-status.svelte';
  import { loadCategoryHistory, type Range, rangeOptions } from './api.ts';
  import { describeCategory } from './categories.ts';
  import { axisTicks, bucketRows, size } from './chart.ts';

  interface Props {
    currency: string;
    accountId?: string;
    /** Loads again when this changes. */
    version: unknown;
  }

  let { currency, accountId, version }: Props = $props();

  const RANGES = rangeOptions(['month', '1m', '3m', '6m', '1y', '3y', 'all']);
  // Room a date needs under its bar.
  const LABEL_WIDTH = 44;

  let range = $state<Range>('1y');
  let width = $state(0);
  let active = $state<number>();

  const resource = createResource(() => {
    void version;
    return loadCategoryHistory(range, accountId);
  });
  const history = $derived(resource.data?.currencies.find((item) => item.currency === currency));
  const bucketSize = $derived(resource.data?.bucket ?? 'month');

  const bars = $derived(
    history?.buckets.map((bucket) => ({
      date: bucket.date,
      rows: bucketRows(history, bucket),
      total: bucket.total,
    })) ?? [],
  );
  const ticks = $derived(axisTicks(Math.max(0, ...bars.map(({ total }) => size(total)))));
  const top = $derived(ticks.at(-1) || 1);
  const labelEvery = $derived(Math.max(1, Math.ceil((bars.length * LABEL_WIDTH) / width)));
  const compact = new Intl.NumberFormat(undefined, { notation: 'compact' });

  const money = (amount: string) => formatMoney(amount, currency);
  const shortName = (date: string) =>
    bucketSize === 'month' ? formatPart(date, { month: 'short' }) : formatDay(date);

  function longName(date: string) {
    if (bucketSize === 'month') return formatPart(date, { month: 'long', year: 'numeric' });
    const day = formatPart(date, { day: 'numeric', month: 'long', year: 'numeric' });
    return bucketSize === 'week' ? `Week of ${day}` : day;
  }

  function summarise({ date, rows, total }: (typeof bars)[number]) {
    const parts = rows.map((row) => `${describeCategory(row).label} ${money(row.amount)}`);
    return [longName(date), `total ${money(total)}`, ...parts].join(', ');
  }
</script>

<Card class="flex h-full flex-col gap-3 overflow-auto p-5">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h2 class="font-bold">Spending by category over time</h2>
    <Segmented label="Range" options={RANGES} bind:value={range} />
  </div>

  <WidgetStatus {resource} class="flex min-h-64 flex-1 flex-col">
    {#if !history}
      <p class="text-muted-foreground flex flex-1 items-center justify-center text-sm">
        No spending in {currency} in this time.
      </p>
    {:else}
      <ul class="mb-4 flex flex-wrap gap-x-4 gap-y-1">
        {#each history.categories as category (category.key)}
          {const look = $derived(describeCategory(category))}
          <li class="text-muted-foreground flex items-center gap-1.5 text-xs">
            <span class={['size-2 rounded-full', look.fill]}></span>
            {look.label}
          </li>
        {/each}
      </ul>

      <div class="flex min-h-52 flex-1 gap-2">
        <!-- The space below is the row of dates beside it. -->
        <div class="text-muted-foreground relative mb-6 w-8 text-xs" aria-hidden="true">
          {#each ticks as tick (tick)}
            <span class="absolute right-0 translate-y-1/2" style:bottom="{(tick / top) * 100}%">
              {compact.format(tick)}
            </span>
          {/each}
        </div>

        <div class="relative flex min-w-0 flex-1 flex-col" bind:clientWidth={width}>
          <div class="relative flex-1">
            {#each ticks as tick (tick)}
              <div class="absolute inset-x-0 border-t" style:bottom="{(tick / top) * 100}%"></div>
            {/each}
            <div class="absolute inset-0 flex" role="group" aria-label="Spending per {bucketSize}">
              {#each bars as bar, index (bar.date)}
                <button
                  type="button"
                  class={[
                    'flex h-full min-w-0 flex-1 cursor-default flex-col-reverse items-center rounded-md px-px',
                    active === index && 'bg-muted/50',
                  ]}
                  aria-label={summarise(bar)}
                  onpointerenter={() => (active = index)}
                  onpointerleave={() => (active = undefined)}
                  onfocus={() => (active = index)}
                  onblur={() => (active = undefined)}
                >
                  <!-- Stacked in the order of the legend, the biggest at the bottom. -->
                  {#each history.categories as category (category.key)}
                    {const row = $derived(bar.rows.find(({ key }) => key === category.key))}
                    {#if row}
                      <span
                        class={[
                          'border-card w-full max-w-8 shrink-0 border-t-2 last:rounded-t-sm',
                          describeCategory(category).fill,
                        ]}
                        style:height="{(size(row.amount) / top) * 100}%"
                      ></span>
                    {/if}
                  {/each}
                </button>
              {/each}
            </div>

            {#if active !== undefined && bars[active]}
              {const bar = $derived(bars[active])}
              {const isLeftHalf = $derived(active < bars.length / 2)}
              <!-- Beside the bar, towards the middle, so that it stays inside the card. -->
              <div
                class="bg-muted border-muted-foreground/40 pointer-events-none absolute top-0 z-10 w-60 max-w-full rounded-lg border p-3 text-xs shadow-xl"
                style:left={isLeftHalf ? `${((active + 1) / bars.length) * 100}%` : undefined}
                style:right={isLeftHalf ? undefined : `${(1 - active / bars.length) * 100}%`}
                role="tooltip"
              >
                <div class="mb-2 flex justify-between gap-3">
                  <span class="font-bold">{longName(bar.date)}</span>
                  <span class="text-money-out whitespace-nowrap tabular-nums">
                    {money(bar.total)}
                  </span>
                </div>
                <ul class="flex flex-col gap-1">
                  {#each bar.rows as row (row.key)}
                    {const look = $derived(describeCategory(row))}
                    <li class="flex items-center gap-2">
                      <span class={['size-2 shrink-0 rounded-full', look.fill]}></span>
                      <span class="min-w-0 flex-1 truncate">{look.label}</span>
                      <span class="tabular-nums">{money(withoutSign(row.amount))}</span>
                    </li>
                  {:else}
                    <li class="text-muted-foreground">Nothing spent.</li>
                  {/each}
                </ul>
              </div>
            {/if}
          </div>

          <div class="text-muted-foreground mt-2 flex h-4 text-xs" aria-hidden="true">
            {#each bars as bar, index (bar.date)}
              <!-- Counted from the end: the newest bar always has its name. -->
              <span class="relative min-w-0 flex-1">
                {#if (bars.length - 1 - index) % labelEvery === 0}
                  <span class="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                    {shortName(bar.date)}
                  </span>
                {/if}
              </span>
            {/each}
          </div>
        </div>
      </div>
    {/if}
  </WidgetStatus>
</Card>
