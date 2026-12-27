<!-- Creates a recurring payment, or changes the one passed in. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { untrack } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { errorMessage } from '#lib/shared/api/error-message.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import CurrencySelect from '#lib/shared/ui/currency-select/currency-select.svelte';
  import { Input } from '#lib/shared/ui/input/index.ts';
  import { Label } from '#lib/shared/ui/label/index.ts';
  import Modal from '#lib/shared/ui/modal/modal.svelte';
  import Select from '#lib/shared/ui/select/select.svelte';
  import { createPayment, updatePayment } from './api.ts';
  import { initialPaymentForm, paymentProblem, toPaymentBody } from './payment-form.ts';

  interface Props {
    payment?: Schemas['RecurringPaymentResponse'];
    categories: Schemas['CategoryResponse'][];
    /** Chosen for a new payment. */
    currency?: string;
    /** The day of the month a new payment starts with. */
    dayOfMonth?: number;
    onsaved: () => Promise<void>;
    onclose: () => void;
  }

  let { payment, categories, currency, dayOfMonth, onsaved, onclose }: Props = $props();

  // The fields start from the payment and are the user's from then on.
  const form = $state(untrack(() => initialPaymentForm(payment, currency, dayOfMonth)));
  let problem = $state<string | null>(null);
  let isSaving = $state(false);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    problem = paymentProblem(form);
    if (problem) return;

    isSaving = true;
    try {
      const body = toPaymentBody(form);
      if (payment) await updatePayment(payment.id, body);
      else await createPayment(body);
      await onsaved();
      toast.success('Recurring payment saved');
      onclose();
    } catch (error) {
      problem = errorMessage(error, 'Could not save the recurring payment');
      isSaving = false;
    }
  }
</script>

<Modal title={payment ? 'Edit recurring payment' : 'New recurring payment'} {onclose}>
  <form class="flex flex-col gap-3" onsubmit={save}>
    <div class="flex flex-col gap-1.5">
      <Label for="payment-name">Name</Label>
      <Input id="payment-name" bind:value={form.name} maxlength={50} autocomplete="off" />
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div class="flex flex-col gap-1.5">
        <Label for="payment-amount">Expected amount (money out)</Label>
        <Input id="payment-amount" bind:value={form.amount} inputmode="decimal" />
      </div>
      <div class="flex flex-col gap-1.5">
        <Label for="payment-day">Day of the month</Label>
        <Input id="payment-day" bind:value={form.dayOfMonth} inputmode="numeric" maxlength={2} />
      </div>
    </div>
    <p class="text-muted-foreground -mt-1 text-xs">A month without that day uses its last one.</p>

    <div class="flex flex-col gap-1.5">
      <Label for="payment-currency">Currency</Label>
      <CurrencySelect id="payment-currency" bind:value={form.currency} />
    </div>

    <div class="flex flex-col gap-1.5">
      <Label for="payment-category">Category</Label>
      <Select id="payment-category" bind:value={form.categoryId}>
        <option value="" disabled>Choose a category</option>
        {#each categories as category (category.id)}
          <option value={category.id}>{category.name}</option>
        {/each}
      </Select>
      {#if categories.length === 0}
        <p class="text-muted-foreground text-xs">
          A payment needs a category:
          <a href="/categories" class="text-primary underline" onclick={onclose}>add one first</a>.
        </p>
      {/if}
    </div>

    {#if problem}
      <p role="alert" class="text-destructive text-sm">{problem}</p>
    {/if}
    <div class="flex justify-end gap-2">
      <Button variant="ghost" onclick={onclose}>Cancel</Button>
      <Button type="submit" disabled={isSaving}>Save</Button>
    </div>
  </form>
</Modal>
