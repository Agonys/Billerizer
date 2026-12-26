<script lang="ts">
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import { NAV_ITEMS } from './nav-items.ts';

  interface Props {
    /** Chooses the account to look at, above the pages. */
    switcher: Snippet;
    /** The signed-in user, at the bottom of the sidebar. */
    account: Snippet;
    children: Snippet;
  }

  let { switcher, account, children }: Props = $props();
</script>

<!-- A sidebar on a wide window, a bar on top of a narrow one. -->
<div class="flex min-h-dvh flex-col md:flex-row">
  <aside
    class="bg-sidebar flex shrink-0 flex-wrap items-center gap-3 border-b p-3 md:sticky md:top-0 md:h-dvh md:w-56 md:flex-col md:flex-nowrap md:items-stretch md:border-r md:border-b-0"
  >
    <a href="/" class="flex items-center gap-2 px-1">
      <img src="/logo.svg" alt="" class="size-7" />
      <span class="text-sm font-bold tracking-[0.2em]">BILLERIZER</span>
    </a>

    <div class="ml-auto w-44 min-w-0 md:mt-2 md:ml-0 md:w-auto">
      {@render switcher()}
    </div>

    <nav
      class="order-last flex w-full flex-wrap gap-1 md:order-none md:mt-2 md:flex-col md:flex-nowrap"
    >
      {#each NAV_ITEMS as { href, label, icon: Icon } (href)}
        <a
          {href}
          aria-current={page.url.pathname === href ? 'page' : undefined}
          class="text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground flex items-center gap-2 rounded-md px-2 py-1.5 text-sm"
        >
          <Icon class="size-4" />
          {label}
        </a>
      {/each}
    </nav>

    <div class="max-w-56 min-w-0 md:mt-auto md:max-w-none md:border-t md:pt-3">
      {@render account()}
    </div>
  </aside>

  <main class="flex min-w-0 flex-1 flex-col gap-4 p-4 md:p-6">
    {@render children()}
  </main>
</div>
