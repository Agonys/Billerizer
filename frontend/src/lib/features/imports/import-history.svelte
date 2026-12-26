<!-- Past imports, each with a way to undo it. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Undo from '@lucide/svelte/icons/undo-2';
  import { formatDateTime } from '#lib/shared/dates.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';

  interface Props {
    imports: Schemas['ImportResponse'][];
    /** To name the account of each import. */
    accounts: Schemas['AccountResponse'][];
    onundo: (batch: Schemas['ImportResponse']) => void;
  }

  let { imports, accounts, onundo }: Props = $props();

  function accountName(accountId: string) {
    const account = accounts.find(({ id }) => id === accountId);
    return account ? `${account.name} · ${account.currency}` : 'Unknown account';
  }
</script>

<ul class="bg-card max-w-2xl divide-y rounded-lg border">
  {#each imports as batch (batch.id)}
    <li class="flex items-center gap-3 px-4 py-3">
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium" title={batch.fileName}>{batch.fileName}</p>
        <p class="text-muted-foreground text-xs">
          {formatDateTime(batch.importedAt)} · {accountName(batch.accountId)}
        </p>
        <p class="text-muted-foreground text-xs tabular-nums">
          {batch.importedCount} imported · {batch.duplicateCount} already there ·
          {batch.skippedCount} skipped
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        aria-label="Undo the import of {batch.fileName}"
        onclick={() => onundo(batch)}
      >
        <Undo /> Undo
      </Button>
    </li>
  {/each}
</ul>
