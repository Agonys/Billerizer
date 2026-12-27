<!-- Cheetos looks over the edge of a card and shows one finding at a time. -->
<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import Card from '#lib/shared/ui/card/card.svelte';
  import type { Finding } from './finding.ts';

  interface Props {
    findings: Finding[];
    class?: string;
  }

  let { findings, class: className }: Props = $props();

  let chosen = $state(0);
  // The list can get shorter, say after switching the account.
  const index = $derived(Math.min(chosen, findings.length - 1));
  const finding = $derived(findings[index]);

  function step(by: number) {
    chosen = (index + by + findings.length) % findings.length;
  }
</script>

{#if finding}
  <section aria-label="Cheetos says" class={['flex flex-col', className]}>
    <img src="/cheetos-peek.svg" alt="" class="relative mr-6 ml-auto block w-40 shrink-0" />
    <Card
      class="border-primary flex min-h-0 flex-1 flex-col gap-3 overflow-auto border-t-3 p-5 *:shrink-0"
    >
      <div class="flex items-start justify-between gap-3">
        <h2 class="text-base font-bold break-words">{finding.title}</h2>
        {#if findings.length > 1}
          <div class="text-muted-foreground flex shrink-0 items-center gap-1 text-xs tabular-nums">
            {index + 1} of {findings.length}
            <Button variant="ghost" size="icon-xs" aria-label="Previous" onclick={() => step(-1)}>
              <ChevronLeft />
            </Button>
            <Button variant="ghost" size="icon-xs" aria-label="Next" onclick={() => step(1)}>
              <ChevronRight />
            </Button>
          </div>
        {/if}
      </div>
      <p class="text-muted-foreground text-sm break-words">{finding.text}</p>
      {#if finding.link}
        <Button size="sm" class="self-start" href={finding.link.href}>{finding.link.label}</Button>
      {/if}
      <dl class="flex flex-wrap gap-x-10 gap-y-2 border-t pt-3">
        {#each finding.stats as { label, value } (label)}
          <div>
            <dt class="text-muted-foreground text-xs">{label}</dt>
            <dd class="text-sm font-semibold tabular-nums">{value}</dd>
          </div>
        {/each}
      </dl>
    </Card>
  </section>
{/if}
