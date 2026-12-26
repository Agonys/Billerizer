<script lang="ts">
  import { page } from '$app/state';
  import { Button } from '#lib/shared/ui/button/index.ts';

  const isMissing = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{isMissing ? 'Page not found' : 'Something went wrong'} · Billerizer</title>
</svelte:head>

<main class="flex min-h-dvh flex-col items-center justify-center gap-3 p-4 text-center">
  <h1 class="text-lg font-semibold">{isMissing ? 'Page not found' : 'Something went wrong'}</h1>
  {#if isMissing}
    <Button href="/">Go home</Button>
  {:else}
    <p class="text-muted-foreground text-sm">The app couldn’t load. Is the API running?</p>
    <Button onclick={() => location.reload()}>Try again</Button>
  {/if}
</main>
