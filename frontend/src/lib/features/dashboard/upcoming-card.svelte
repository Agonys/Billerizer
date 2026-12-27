<!-- What is still to be paid this month, in one currency. -->
<script lang="ts">
  import { formatDay, formatPart, today } from '#lib/shared/dates.ts';
  import { formatMoney, hasAmount } from '#lib/shared/money.ts';
  import { createResource } from '#lib/shared/resource.svelte.ts';
  import { loadPaymentCalendar } from './api.ts';
  import StatCard from './stat-card.svelte';
  import { summarizeUpcoming } from './upcoming.ts';

  interface Props {
    currency: string;
    /** Loads again when this changes. */
    version: unknown;
  }

  let { currency, version }: Props = $props();

  const now = today();
  const month = formatPart(now, { month: 'long' });
  const resource = createResource(() => {
    void version;
    return loadPaymentCalendar(now);
  });

  const summary = $derived(resource.data && summarizeUpcoming(resource.data, currency));
</script>

<StatCard
  title="Upcoming payments"
  value={summary ? formatMoney(summary.upcoming, currency) : '…'}
  valueClass={summary && hasAmount(summary.upcoming) ? 'text-money-out' : undefined}
>
  {#snippet note()}
    {#if resource.hasError}
      This couldn’t load.
    {:else if summary}
      {summary.count > 0 ? `${summary.count} still due in` : 'Nothing else due in'}
      {month}
      {#if hasAmount(summary.overdue)}
        · <span class="text-money-out">{formatMoney(summary.overdue, currency)} overdue</span>
      {/if}
    {:else}
      &nbsp;
    {/if}
  {/snippet}
  {#snippet footer()}
    {#if summary?.next}
      <p class="truncate">Next: {summary.next.name}</p>
      <p class="text-muted-foreground text-xs">{formatDay(summary.next.dueOn)}</p>
    {:else}
      <a href="/recurring-payments" class="text-primary hover:underline">Recurring payments</a>
    {/if}
  {/snippet}
</StatCard>
