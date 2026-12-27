<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Plus from '@lucide/svelte/icons/plus';
  import { toast } from 'svelte-sonner';
  import { refreshAll } from '$app/navigation';
  import { findSelectedAccount } from '#lib/features/accounts/selection.svelte.ts';
  import { deletePayment, updatePayment } from '#lib/features/recurring-payments/api.ts';
  import PaymentDialog from '#lib/features/recurring-payments/payment-dialog.svelte';
  import PaymentList from '#lib/features/recurring-payments/payment-list.svelte';
  import { errorMessage } from '#lib/shared/api/error-message.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import ConfirmDialog from '#lib/shared/ui/confirm-dialog/confirm-dialog.svelte';
  import EmptyState from '#lib/shared/ui/empty-state/empty-state.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  let isAdding = $state(false);
  let edited = $state<Schemas['RecurringPaymentResponse']>();
  let deleted = $state<Schemas['RecurringPaymentResponse']>();

  const currency = $derived(
    (findSelectedAccount(data.accounts) ?? data.accounts[0])?.currency ?? '',
  );

  async function toggle({ id, isActive }: Schemas['RecurringPaymentResponse']) {
    try {
      await updatePayment(id, { isActive: !isActive });
      await refreshAll();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not change the recurring payment'));
    }
  }
</script>

<PageHeader title="Recurring payments">
  {#snippet actions()}
    <Button onclick={() => (isAdding = true)}><Plus /> New payment</Button>
  {/snippet}
</PageHeader>

{#if data.payments.length === 0}
  <EmptyState
    message="No recurring payments yet. Add rent, bills and subscriptions to see them in the calendar."
  >
    <Button onclick={() => (isAdding = true)}>New payment</Button>
  </EmptyState>
{:else}
  <p class="text-muted-foreground max-w-2xl text-sm">
    A payment counts as paid by a transaction of any account with the same category and currency,
    within 10% of the amount, booked up to 5 days before or after it is due.
  </p>
  <PaymentList
    payments={data.payments}
    categories={data.categories}
    ontoggle={toggle}
    onedit={(payment) => (edited = payment)}
    ondelete={(payment) => (deleted = payment)}
  />
{/if}

{#if isAdding || edited}
  <PaymentDialog
    payment={edited}
    categories={data.categories}
    {currency}
    onsaved={refreshAll}
    onclose={() => {
      isAdding = false;
      edited = undefined;
    }}
  />
{/if}

{#if deleted}
  {const payment = $derived(deleted)}
  <ConfirmDialog
    title="Delete recurring payment?"
    message="“{payment.name}” will be deleted. Transactions are not touched."
    onconfirm={async () => {
      await deletePayment(payment.id);
      await refreshAll();
    }}
    onclose={() => (deleted = undefined)}
  />
{/if}
