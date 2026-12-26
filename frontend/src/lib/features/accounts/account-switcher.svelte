<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Select from '#lib/shared/ui/select/select.svelte';
  import { findSelectedAccount, selectAccount } from './selection.svelte.ts';

  interface Props {
    accounts: Schemas['AccountResponse'][];
    /** Lets the page show the newly chosen account. */
    onchange: () => void;
  }

  let { accounts, onchange }: Props = $props();

  function choose(event: Event & { currentTarget: HTMLSelectElement }) {
    selectAccount(event.currentTarget.value);
    onchange();
  }
</script>

<Select aria-label="Account" value={findSelectedAccount(accounts)?.id ?? ''} onchange={choose}>
  <option value="">All accounts</option>
  {#each accounts as account (account.id)}
    <option value={account.id}>{account.name} · {account.currency}</option>
  {/each}
</Select>
