<!-- Every currency the browser knows. Nothing is chosen at first: no currency is assumed. -->
<script lang="ts">
  import Select from '#lib/shared/ui/select/select.svelte';

  let { id, value = $bindable() }: { id: string; value: string } = $props();

  const names = new Intl.DisplayNames(undefined, { type: 'currency' });
  const currencies = Intl.supportedValuesOf('currency');
</script>

<Select {id} bind:value>
  <option value="" disabled>Choose a currency</option>
  {#each currencies as code (code)}
    <option value={code}>{code} – {names.of(code)}</option>
  {/each}
</Select>
