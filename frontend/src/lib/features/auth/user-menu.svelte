<!-- The signed-in user in the top bar. Opens the way to the profile and to signing out. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import LogOut from '@lucide/svelte/icons/log-out';
  import UserRound from '@lucide/svelte/icons/user-round';
  import { toast } from 'svelte-sonner';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import UserAvatar from '#lib/shared/ui/user-avatar/user-avatar.svelte';
  import { signOut } from './session.ts';

  let { user }: { user: Schemas['MeResponse'] } = $props();

  const menuId = $props.id();
  let menu: HTMLDivElement;

  async function leave() {
    try {
      await signOut();
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  }
</script>

<button
  type="button"
  popovertarget={menuId}
  aria-label="Your account"
  class="focus-visible:ring-ring/50 flex min-w-0 items-center gap-3 rounded-lg outline-none focus-visible:ring-3"
>
  <span class="hidden min-w-0 text-right sm:block">
    <span class="block max-w-56 truncate text-sm font-semibold">{user.displayName}</span>
    <span class="text-muted-foreground block max-w-56 truncate text-xs">{user.email}</span>
  </span>
  <UserAvatar name={user.displayName} url={user.avatarUrl} class="size-9" />
</button>

<!-- The browser closes a popover on Escape and on a click outside. -->
<div
  bind:this={menu}
  id={menuId}
  popover="auto"
  class="bg-muted text-foreground fixed inset-auto top-16 right-4 m-0 w-44 rounded-xl p-1.5 shadow-lg md:right-6"
>
  <Button
    variant="ghost"
    href="/profile"
    class="hover:bg-card dark:hover:bg-card w-full justify-start"
    onclick={() => menu.hidePopover()}
  >
    <UserRound /> Profile
  </Button>
  <Button
    variant="ghost"
    class="hover:bg-card dark:hover:bg-card w-full justify-start"
    onclick={leave}
  >
    <LogOut /> Sign out
  </Button>
</div>
