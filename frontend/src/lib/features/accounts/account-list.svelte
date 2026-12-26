<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import Pencil from '@lucide/svelte/icons/pencil';
  import { formatDate } from '#lib/shared/dates.ts';
  import { formatMoney } from '#lib/shared/money.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';

  interface Props {
    accounts: Schemas['AccountResponse'][];
    onedit: (account: Schemas['AccountResponse']) => void;
  }

  let { accounts, onedit }: Props = $props();
</script>

<ul class="bg-card max-w-2xl divide-y rounded-lg border">
  {#each accounts as account (account.id)}
    <li class="flex items-center gap-3 px-4 py-3">
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium">{account.name}</p>
        <p class="text-muted-foreground text-xs">{account.currency}</p>
      </div>
      <div class="text-right">
        <p class="text-sm tabular-nums">
          {formatMoney(account.openingBalance, account.currency)}
        </p>
        <p class="text-muted-foreground text-xs">Opened {formatDate(account.openingDate)}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Edit {account.name}"
        title="Edit"
        onclick={() => onedit(account)}
      >
        <Pencil />
      </Button>
    </li>
  {/each}
</ul>
