<!-- A page that could not load. The sidebar stays. -->
<script lang="ts">
  import { Button } from '#lib/shared/ui/button/index.ts';
  import EmptyState from '#lib/shared/ui/empty-state/empty-state.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
</script>

<PageHeader title="Something went wrong" />
<EmptyState message="This page couldn’t load. Check your connection and try again.">
  <Button onclick={() => location.reload()}>Try again</Button>
</EmptyState>
