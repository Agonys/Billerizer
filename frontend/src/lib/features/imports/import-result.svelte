<!-- What the last import did. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import type { Snippet } from 'svelte';

  interface Props {
    result: Schemas['ImportResponse'];
    accountName: string;
    /** Where to go from here. */
    children: Snippet;
  }

  let { result, accountName, children }: Props = $props();

  const counts = $derived([
    { label: 'Imported', count: result.importedCount },
    { label: 'Already there', count: result.duplicateCount },
    { label: 'Skipped (not booked or zero)', count: result.skippedCount },
  ]);
</script>

<section
  role="status"
  class="bg-card border-primary flex max-w-2xl flex-col gap-3 rounded-xl border-t-3 p-4"
>
  <h2 class="text-sm font-semibold break-words">
    Imported “{result.fileName}” into {accountName}
  </h2>
  <dl class="grid grid-cols-3 gap-3">
    {#each counts as { label, count } (label)}
      <div class="flex flex-col-reverse justify-end">
        <dt class="text-muted-foreground text-xs">{label}</dt>
        <dd class="text-2xl font-semibold tabular-nums">{count}</dd>
      </div>
    {/each}
  </dl>
  <div class="flex justify-end">{@render children()}</div>
</section>
