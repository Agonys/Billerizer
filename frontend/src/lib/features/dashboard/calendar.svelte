<!-- A month with a dot for what happened or is due on each day, and the chosen day below. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { addDays, addMonths, formatPart, today } from '#lib/shared/dates.ts';
  import { createResource } from '#lib/shared/resource.svelte.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import Card from '#lib/shared/ui/card/card.svelte';
  import WidgetStatus from '#lib/shared/ui/widget-status/widget-status.svelte';
  import { listAll, loadDailyTotals, loadPaymentCalendar } from './api.ts';
  import { groupByDay, monthGrid } from './calendar.ts';
  import DayDetails from './day-details.svelte';
  import DotMark from './dot-mark.svelte';
  import { dotOf, paymentDotOf, uniqueDots } from './dots.ts';

  interface Props {
    accounts: Schemas['AccountResponse'][];
    categories: Schemas['CategoryResponse'][];
    accountId?: string;
    /** Loads again when this changes. */
    version: unknown;
    onadd: (date: string) => void;
    onaddpayment: (date: string) => void;
  }

  let { accounts, categories, accountId, version, onadd, onaddpayment }: Props = $props();

  const now = today();
  let selected = $state(now);
  // The month follows the chosen day.
  const month = $derived(addMonths(selected, 0));
  const days = $derived(monthGrid(month));

  const resource = createResource(async () => {
    void version;
    const to = addDays(addMonths(month, 1), -1);
    const [transactions, { days: totals }, { payments }] = await Promise.all([
      listAll({ accountId, from: month, to }),
      loadDailyTotals(month, to, accountId),
      loadPaymentCalendar(month),
    ]);
    return { transactions, totals, payments };
  });
  const transactions = $derived(resource.data?.transactions ?? []);
  const byDay = $derived(groupByDay(transactions));
  const payments = $derived(resource.data?.payments ?? []);
  const dueByDay = $derived(Map.groupBy(payments, ({ dueOn }) => dueOn));

  // Payments first, so that a full day still shows them.
  const dotsOn = (day: string) =>
    uniqueDots([
      ...(dueByDay.get(day) ?? []).map((payment) => paymentDotOf(payment, categories)),
      ...(byDay.get(day) ?? []).map((transaction) => dotOf(transaction, categories)),
    ]);
  // Each kind of dot once, for the legend. One "Upcoming" stands for all their rings.
  const legend = $derived(
    uniqueDots([
      ...transactions.map((transaction) => dotOf(transaction, categories)),
      ...payments.map((payment) =>
        payment.status === 'upcoming'
          ? { label: 'Upcoming', fill: 'border-muted-foreground', isRing: true }
          : paymentDotOf(payment, categories),
      ),
    ]),
  );

  const WEEKDAYS = Array.from({ length: 7 }, (_, index) =>
    // 2024-01-01 was a Monday.
    formatPart(addDays('2024-01-01', index), { weekday: 'short' }),
  );

  function showMonth(by: number) {
    const next = addMonths(month, by);
    selected = next === addMonths(now, 0) ? now : next;
  }
</script>

<Card class="@container flex h-full flex-col gap-3 overflow-auto p-5 *:shrink-0">
  <div class="flex items-center justify-between gap-2">
    <Button
      variant="secondary"
      size="icon-sm"
      aria-label="Previous month"
      onclick={() => showMonth(-1)}
    >
      <ChevronLeft />
    </Button>
    <h2 class="text-sm font-bold whitespace-nowrap @[14rem]:text-base">
      {formatPart(month, { month: 'long', year: 'numeric' })}
    </h2>
    <Button variant="secondary" size="icon-sm" aria-label="Next month" onclick={() => showMonth(1)}>
      <ChevronRight />
    </Button>
  </div>

  <div class="grid grid-cols-7 gap-y-1 text-center @md:gap-x-1">
    {#each WEEKDAYS as weekday (weekday)}
      <span class="text-muted-foreground text-xs">{weekday}</span>
    {/each}
    {#each days as day (day)}
      {const dots = $derived(dotsOn(day))}
      <button
        type="button"
        class={[
          'flex h-10 flex-col items-center gap-1 rounded-lg border border-transparent pt-1 text-sm tabular-nums',
          !day.startsWith(month.slice(0, 7)) && 'text-muted-foreground/60',
          day === now && 'border-primary',
          day === selected ? 'bg-primary text-primary-foreground font-bold' : 'hover:bg-muted',
        ]}
        aria-label={formatPart(day, { dateStyle: 'full' })}
        aria-pressed={day === selected}
        aria-current={day === now ? 'date' : undefined}
        onclick={() => (selected = day)}
      >
        {Number(day.slice(8))}
        <span class="flex gap-0.5">
          {#each dots.slice(0, 3) as dot (dot.label)}
            <DotMark {dot} isOnPrimary={day === selected} />
          {/each}
        </span>
      </button>
    {/each}
  </div>

  <!-- The month and the buttons stay where they are; a full day scrolls between them. -->
  <WidgetStatus {resource} class="min-h-36 flex-1 overflow-y-auto">
    {#if legend.length > 0}
      <ul class="mb-3 flex flex-wrap gap-x-3 gap-y-1">
        {#each legend as dot (dot.label)}
          <li class="text-muted-foreground flex items-center gap-1.5 text-xs">
            <DotMark {dot} />
            {dot.label}
          </li>
        {/each}
      </ul>
    {/if}
    <DayDetails
      date={selected}
      transactions={byDay.get(selected) ?? []}
      payments={dueByDay.get(selected) ?? []}
      isOneAccount={accountId !== undefined}
      totals={resource.data?.totals.filter(({ date }) => date === selected) ?? []}
      {accounts}
      {categories}
    />
  </WidgetStatus>

  <div class="flex flex-col items-start">
    <Button variant="link" class="px-0" onclick={() => onadd(selected)}>
      + Add transaction on this day
    </Button>
    <Button variant="link" class="px-0" onclick={() => onaddpayment(selected)}>
      + Add recurring payment on this day
    </Button>
  </div>
</Card>
