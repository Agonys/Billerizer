<!-- Creates an account, or changes the one passed in. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { untrack } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { ApiError } from '#lib/shared/api/result.ts';
  import { errorMessage } from '#lib/shared/api/error-message.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import CurrencySelect from '#lib/shared/ui/currency-select/currency-select.svelte';
  import { Input } from '#lib/shared/ui/input/index.ts';
  import { Label } from '#lib/shared/ui/label/index.ts';
  import Modal from '#lib/shared/ui/modal/modal.svelte';
  import { accountProblem, initialAccountForm, toAccountBody } from './account-form.ts';
  import { createAccount, updateAccount } from './api.ts';

  interface Props {
    account?: Schemas['AccountResponse'];
    onsaved: () => Promise<void>;
    /** Gets the account that was just created. */
    oncreated?: (account: Schemas['AccountResponse']) => void;
    /** Said below the opening balance and date. */
    balanceHint?: string;
    onclose: () => void;
  }

  let {
    account,
    onsaved,
    oncreated,
    balanceHint = 'What the account held on that day, before its first transaction.',
    onclose,
  }: Props = $props();

  // The fields start from the account and are the user's from then on.
  const form = $state(untrack(() => initialAccountForm(account)));
  let problem = $state<string | null>(null);
  let isSaving = $state(false);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    problem = accountProblem(form);
    if (problem) return;

    isSaving = true;
    try {
      const body = toAccountBody(form);
      if (account) {
        // The currency of an account is fixed.
        const { currency: _, ...changes } = body;
        await updateAccount(account.id, changes);
        await onsaved();
      } else {
        const created = await createAccount(body);
        await onsaved();
        oncreated?.(created);
      }
      toast.success('Account saved');
      onclose();
    } catch (error) {
      const isTaken = error instanceof ApiError && error.status === 409;
      problem = isTaken
        ? 'You already have an account with this name.'
        : errorMessage(error, 'Could not save the account');
      isSaving = false;
    }
  }
</script>

<Modal title={account ? 'Edit account' : 'New account'} {onclose}>
  <form class="flex flex-col gap-4" onsubmit={save}>
    <div class="flex flex-col gap-1.5">
      <Label for="account-name">Name</Label>
      <Input id="account-name" bind:value={form.name} maxlength={50} autocomplete="off" />
    </div>

    <div class="flex flex-col gap-1.5">
      <Label for="account-currency">Currency</Label>
      {#if account}
        <p id="account-currency" class="text-sm">{account.currency} (can’t be changed)</p>
      {:else}
        <CurrencySelect id="account-currency" bind:value={form.currency} />
      {/if}
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div class="flex flex-col gap-1.5">
        <Label for="account-balance">Opening balance</Label>
        <Input id="account-balance" bind:value={form.openingBalance} inputmode="decimal" />
      </div>
      <div class="flex flex-col gap-1.5">
        <Label for="account-date">Opening date</Label>
        <Input id="account-date" type="date" bind:value={form.openingDate} />
      </div>
    </div>
    <p class="text-muted-foreground -mt-2 text-xs">
      {balanceHint}
    </p>

    {#if problem}
      <p role="alert" class="text-destructive text-sm">{problem}</p>
    {/if}
    <div class="flex justify-end gap-2">
      <Button variant="ghost" onclick={onclose}>Cancel</Button>
      <Button type="submit" disabled={isSaving}>Save</Button>
    </div>
  </form>
</Modal>
