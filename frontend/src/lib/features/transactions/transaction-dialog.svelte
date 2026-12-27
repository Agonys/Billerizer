<!-- Adds a transaction, or changes the one passed in. -->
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
  import { createTransaction, updateTransaction } from './api.ts';
  import {
    initialTransactionForm,
    toNewTransaction,
    toTransactionChanges,
    transactionProblem,
  } from './transaction-form.ts';

  interface Props {
    transaction?: Schemas['TransactionResponse'];
    accounts: Schemas['AccountResponse'][];
    categories: Schemas['CategoryResponse'][];
    /** Chosen for a new transaction. */
    accountId?: string;
    /** The date a new transaction starts with. */
    bookedOn?: string;
    onsaved: () => Promise<void>;
    onclose: () => void;
  }

  let { transaction, accounts, categories, accountId, bookedOn, onsaved, onclose }: Props =
    $props();

  const hasAccounts = $derived(accounts.length > 0);
  // The fields start from the transaction and are the user's from then on.
  const form = $state(
    untrack(() => {
      const onlyAccount = accounts.length === 1 ? accounts[0]?.id : undefined;
      return initialTransactionForm(transaction, accountId ?? onlyAccount, bookedOn);
    }),
  );
  let problem = $state<string | null>(null);
  let isSaving = $state(false);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    problem = transactionProblem(form, hasAccounts);
    if (problem) return;

    isSaving = true;
    try {
      if (transaction) {
        const changes = { ...toTransactionChanges(form), accountId: form.accountId };
        await updateTransaction(transaction.id, changes);
      } else {
        await createTransaction(toNewTransaction(form, hasAccounts));
      }
      await onsaved();
      toast.success('Transaction saved');
      onclose();
    } catch (error) {
      problem = errorMessage(error, 'Could not save the transaction');
      isSaving = false;
    }
  }
</script>

<Modal title={transaction ? 'Edit transaction' : 'New transaction'} {onclose}>
  <form class="flex flex-col gap-3" onsubmit={save}>
    <fieldset class="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1">
      <legend class="sr-only">Direction</legend>
      {#each [['out', '− Money out'], ['in', '+ Money in']] as const as [value, label] (value)}
        <label>
          <input type="radio" class="peer sr-only" bind:group={form.direction} {value} />
          <span
            class="text-muted-foreground peer-checked:bg-background peer-checked:text-foreground peer-focus-visible:outline-ring block cursor-pointer rounded-md py-1 text-center text-sm peer-focus-visible:outline-2"
          >
            {label}
          </span>
        </label>
      {/each}
    </fieldset>

    <div class="grid grid-cols-2 gap-3">
      <div class="flex flex-col gap-1.5">
        <Label for="transaction-amount">Amount</Label>
        <Input id="transaction-amount" bind:value={form.amount} inputmode="decimal" />
      </div>
      <div class="flex flex-col gap-1.5">
        <Label for="transaction-date">Date</Label>
        <Input id="transaction-date" type="date" bind:value={form.bookedOn} />
      </div>
    </div>

    <div class="flex flex-col gap-1.5">
      <Label for="transaction-title">Title</Label>
      <Input id="transaction-title" bind:value={form.title} maxlength={200} autocomplete="off" />
    </div>

    <div class="grid grid-cols-2 gap-3">
      {#if hasAccounts}
        <div class="flex flex-col gap-1.5">
          <Label for="transaction-account">Account</Label>
          <Select id="transaction-account" bind:value={form.accountId}>
            <option value="" disabled>Choose an account</option>
            {#each accounts as account (account.id)}
              <option value={account.id}>{account.name} · {account.currency}</option>
            {/each}
          </Select>
        </div>
      {/if}
      <div class="flex flex-col gap-1.5">
        <Label for="transaction-category">Category</Label>
        <Select id="transaction-category" bind:value={form.categoryId}>
          <option value="">No category</option>
          {#each categories as category (category.id)}
            <option value={category.id}>{category.name}</option>
          {/each}
        </Select>
      </div>
    </div>

    <div class="flex flex-col gap-1.5">
      <Label for="transaction-description">Description (optional)</Label>
      <textarea
        id="transaction-description"
        class="bg-input border-transparent focus-visible:border-ring focus-visible:ring-ring/50 rounded-lg border px-2.5 py-1.5 text-base outline-none focus-visible:ring-3 md:text-sm"
        rows="2"
        maxlength="1000"
        bind:value={form.description}></textarea>
    </div>

    {#if !hasAccounts}
      <fieldset class="flex flex-col gap-2 rounded-lg border p-3">
        <legend class="px-1 text-sm font-medium">Your first account</legend>
        <p class="text-muted-foreground text-xs">
          It is created with this transaction and called “Main”.
        </p>
        <div class="flex flex-col gap-1.5">
          <Label for="first-currency">Currency</Label>
          <CurrencySelect id="first-currency" bind:value={form.currency} />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="first-balance">Balance today, this transaction included</Label>
          <Input id="first-balance" bind:value={form.currentBalance} inputmode="decimal" />
        </div>
      </fieldset>
    {/if}

    {#if problem}
      <p role="alert" class="text-destructive text-sm">{problem}</p>
    {/if}
    <div class="flex justify-end gap-2">
      <Button variant="ghost" onclick={onclose}>Cancel</Button>
      <Button type="submit" disabled={isSaving}>Save</Button>
    </div>
  </form>
</Modal>
