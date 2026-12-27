<!-- Which part of a long list is shown, with links to the pages around it. -->
<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { Button } from '#lib/shared/ui/button/index.ts';

  interface Props {
    page: number;
    pageSize: number;
    total: number;
    /** The address of another page of the list. */
    href: (page: number) => string;
  }

  let { page, pageSize, total, href }: Props = $props();

  const first = $derived((page - 1) * pageSize + 1);
  const last = $derived(Math.min(page * pageSize, total));
</script>

<nav class="flex items-center justify-end gap-2" aria-label="Pages">
  <p class="text-muted-foreground mr-auto text-sm tabular-nums">{first}–{last} of {total}</p>
  <Button
    variant="outline"
    size="icon"
    aria-label="Previous page"
    disabled={page === 1}
    href={href(page - 1)}
  >
    <ChevronLeft />
  </Button>
  <Button
    variant="outline"
    size="icon"
    aria-label="Next page"
    disabled={last === total}
    href={href(page + 1)}
  >
    <ChevronRight />
  </Button>
</nav>
