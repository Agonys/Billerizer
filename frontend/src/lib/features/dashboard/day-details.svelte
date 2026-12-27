<!-- What happened on one day, and what was due. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { formatDay, formatPart } from '#lib/shared/dates.ts';
  import Money from '#lib/shared/ui/money/money.svelte';
  import DotMark from './dot-mark.svelte';
  import { dotOf, paymentDotOf } from './dots.ts';

  interface Props {
    date: string;
    transactions: Schemas['TransactionResponse'][];
    /** The recurring payments due on the day, of all accounts. */
    payments: Schemas['CalendarPaymentResponse'][];
    /** Whether the transactions are those of one account only. */
    isOneAccount: boolean;
    /** What the day came to, one for each currency: they are never added up together. */
    totals: Schemas['DayTotalResponse'][];
    accounts: Schemas['AccountResponse'][];
    categories: Schemas['CategoryResponse'][];
  }

  let { date, transactions, payments, isOneAccount, totals, accounts, categories }: Props =
    $props();

  const accountsById = $derived(new Map(accounts.map((account) => [account.id, account])));

  function describeStatus({ status, transaction }: Schemas['CalendarPaymentResponse']) {
    if (transaction) return `Paid ${formatDay(transaction.bookedOn)}`;
    return status === 'overdue' ? 'Overdue' : 'Upcoming';
  }
</script>

<div class="flex flex-col gap-2 border-t pt-3">
  <div class="flex items-start justify-between gap-3">
    <h3 class="text-sm font-bold">
      {formatPart(date, { weekday: 'long', day: 'numeric', month: 'short' })}
    </h3>
    <div class="flex flex-col items-end text-sm">
      {#each totals as { currency, net } (currency)}
        <Money amount={net} {currency} />
      {/each}
    </div>
  </div>

  {#if payments.length > 0}
    <h4 class="text-muted-foreground text-xs">
      Recurring payments{isOneAccount ? ', all accounts' : ''}
    </h4>
    <ul class="flex flex-col gap-2 border-b pb-2">
      {#each payments as payment (payment.paymentId)}
        <li class="flex items-center gap-2 text-xs">
          <DotMark dot={paymentDotOf(payment, categories)} />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm">{payment.name}</p>
            <p class={payment.status === 'overdue' ? 'text-money-out' : 'text-muted-foreground'}>
              {describeStatus(payment)}
            </p>
          </div>
          <Money
            amount={payment.transaction?.amount ?? payment.expectedAmount}
            currency={payment.currency}
          />
        </li>
      {/each}
    </ul>
  {/if}

  <ul class="flex flex-col gap-2">
    {#each transactions as transaction (transaction.id)}
      {const account = $derived(accountsById.get(transaction.accountId))}
      {const dot = $derived(dotOf(transaction, categories))}
      <li class="flex items-center gap-2 text-xs">
        <DotMark {dot} />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm">{transaction.title}</p>
          <p class="text-muted-foreground truncate">{dot.label} · {account?.name}</p>
        </div>
        {#if account}
          <Money amount={transaction.amount} currency={account.currency} />
        {/if}
      </li>
    {:else}
      <li class="text-muted-foreground text-xs">No transactions on this day.</li>
    {/each}
  </ul>
</div>
