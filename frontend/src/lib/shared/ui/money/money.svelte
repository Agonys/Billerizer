<!-- A movement of money: green in, red out, and always with its sign. -->
<script lang="ts">
  import { formatMoney } from '#lib/shared/money.ts';

  let { amount, currency }: { amount: string; currency: string } = $props();
</script>

<span
  class={[
    'whitespace-nowrap tabular-nums',
    amount.startsWith('-') ? 'text-money-out' : 'text-money-in',
  ]}
>
  {formatMoney(amount, currency, { isSigned: true })}
</span>
