<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    /** Buttons on the right of the title. */
    actions?: Snippet;
  }

  let { title, actions }: Props = $props();
</script>

<svelte:head>
  <title>{title} · Billerizer</title>
</svelte:head>

<header class="flex min-h-8 items-center justify-between gap-4">
  <h1 class="text-lg font-semibold">{title}</h1>
  {@render actions?.()}
</header>
