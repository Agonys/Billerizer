<script lang="ts">
  import { navigating } from '$app/state';
  import { Toaster } from 'svelte-sonner';
  import './layout.css';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

{#if navigating.to}
  <div
    class="bg-primary fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse"
    role="progressbar"
    aria-label="Loading"
  ></div>
{/if}

{@render children()}
<Toaster
  theme="dark"
  position="bottom-right"
  style="--normal-bg: var(--card); --normal-border: var(--border); --normal-text: var(--foreground)"
/>
