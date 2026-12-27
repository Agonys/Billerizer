<script lang="ts">
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import { NAV_ITEMS } from './nav-items.ts';
  import TodayClock from './today-clock.svelte';

  interface Props {
    /** The main thing to do, above the pages. */
    action: Snippet;
    /** The accounts, below the pages. */
    accounts: Snippet;
    /** The signed-in user, on the right of the top bar. */
    user: Snippet;
    children: Snippet;
  }

  let { action, accounts, user, children }: Props = $props();
</script>

<!-- A sidebar on a wide window; on a narrow one it sits on top. -->
<div class="flex min-h-dvh flex-col md:flex-row">
  <aside
    class="bg-sidebar flex shrink-0 flex-col gap-5 border-b p-3.5 md:sticky md:top-0 md:h-dvh md:w-64 md:overflow-y-auto md:border-r md:border-b-0"
  >
    <a href="/" class="flex items-center gap-2.5 px-1 pt-1">
      <img src="/logo.svg" alt="" class="size-7" />
      <span class="text-sm font-bold tracking-[0.2em]">BILLERIZER</span>
    </a>

    {@render action()}

    <nav class="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
      {#each NAV_ITEMS as { href, label, icon: Icon } (href)}
        <a
          {href}
          aria-current={page.url.pathname === href ? 'page' : undefined}
          class="text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary/15 aria-[current=page]:text-primary flex items-center gap-3 rounded-lg px-3 py-2 text-sm aria-[current=page]:font-semibold"
        >
          <Icon class="size-4" />
          {label}
        </a>
      {/each}
    </nav>

    {@render accounts()}
  </aside>

  <div class="flex min-w-0 flex-1 flex-col">
    <header class="flex items-center justify-between gap-4 border-b px-4 py-2.5 md:px-6">
      <TodayClock />
      {@render user()}
    </header>

    <main class="flex min-w-0 flex-1 flex-col gap-4 p-4 md:p-6">
      {@render children()}
    </main>
  </div>
</div>
