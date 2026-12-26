<!-- Uploads a file into an account that the user picks: none is picked for them. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Plus from '@lucide/svelte/icons/plus';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import { Input } from '#lib/shared/ui/input/index.ts';
  import { Label } from '#lib/shared/ui/label/index.ts';
  import Select from '#lib/shared/ui/select/select.svelte';
  import { importFile } from './api.ts';
  import { importProblem, selectionProblem } from './import-problem.ts';

  interface Props {
    accounts: Schemas['AccountResponse'][];
    /** The chosen account, or `''`. */
    accountId: string;
    /** Asks for the dialog that creates an account. */
    oncreateaccount: () => void;
    /** Reloads what the import changed. */
    onimported: (result: Schemas['ImportResponse']) => Promise<void>;
    /** A new attempt begins: what the last one said is out of date. */
    onstart: () => void;
  }

  let { accounts, accountId = $bindable(), oncreateaccount, onimported, onstart }: Props = $props();

  let files = $state<FileList | null>();
  let problem = $state<string | null>(null);
  let isImporting = $state(false);

  const account = $derived(accounts.find(({ id }) => id === accountId));

  async function upload(event: SubmitEvent) {
    event.preventDefault();
    onstart();
    const file = files?.[0];
    problem = selectionProblem(file, accountId);
    if (problem || !file) return;

    isImporting = true;
    try {
      await onimported(await importFile(file, accountId));
    } catch (error) {
      problem = importProblem(error);
    }
    isImporting = false;
  }
</script>

<form class="bg-card flex max-w-2xl flex-col gap-4 rounded-lg border p-4" onsubmit={upload}>
  <div class="flex flex-col gap-1.5">
    <Label for="import-file">Bank file (.har)</Label>
    <Input
      id="import-file"
      type="file"
      accept=".har"
      bind:files
      onchange={() => (problem = null)}
    />
  </div>

  <div class="flex flex-col gap-1.5">
    <Label for="import-account">Import into</Label>
    <div class="flex gap-2">
      <Select id="import-account" bind:value={accountId} onchange={() => (problem = null)}>
        <option value="" disabled>Choose an account</option>
        {#each accounts as { id, name, currency } (id)}
          <option value={id}>{name} · {currency}</option>
        {/each}
      </Select>
      <Button variant="outline" onclick={oncreateaccount}><Plus /> New account</Button>
    </div>
    <p class="text-muted-foreground text-xs">
      {#if account}
        This account is in <strong class="text-foreground">{account.currency}</strong>. The
        transactions in the file must be in {account.currency} too.
      {:else}
        Pick the account that matches this bank account, in the same currency.
      {/if}
    </p>
  </div>

  {#if problem}
    <p role="alert" class="text-destructive text-sm">{problem}</p>
  {/if}
  <div class="flex justify-end">
    <Button type="submit" disabled={isImporting}>{isImporting ? 'Importing…' : 'Import'}</Button>
  </div>
</form>
