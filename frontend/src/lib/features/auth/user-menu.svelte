<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import LogOut from '@lucide/svelte/icons/log-out';
  import { toast } from 'svelte-sonner';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import UserAvatar from '#lib/shared/ui/user-avatar/user-avatar.svelte';
  import { signOut } from './session.ts';

  let { user }: { user: Schemas['MeResponse'] } = $props();

  async function leave() {
    try {
      await signOut();
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  }
</script>

<div class="flex min-w-0 items-center gap-2">
  <UserAvatar name={user.displayName} url={user.avatarUrl} />
  <span class="min-w-0 flex-1 truncate text-sm" title={user.displayName}>{user.displayName}</span>
  <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onclick={leave}>
    <LogOut />
  </Button>
</div>
