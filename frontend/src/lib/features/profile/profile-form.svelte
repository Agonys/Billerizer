<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { toast } from 'svelte-sonner';
  import { ApiError } from '#lib/shared/api/result.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import { Input } from '#lib/shared/ui/input/index.ts';
  import { Label } from '#lib/shared/ui/label/index.ts';
  import UserAvatar from '#lib/shared/ui/user-avatar/user-avatar.svelte';
  import { updateDisplayName } from './api.ts';
  import { displayNameProblem } from './display-name.ts';

  interface Props {
    user: Schemas['MeResponse'];
    /** Lets the page reload what shows the name elsewhere. */
    onsaved: () => Promise<void>;
  }

  let { user, onsaved }: Props = $props();

  // Follows the saved name, and holds what is typed until then.
  let name = $derived(user.displayName);
  let isSaving = $state(false);

  const problem = $derived(displayNameProblem(name));
  const isUnchanged = $derived(name.trim() === user.displayName);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (problem) return;

    isSaving = true;
    try {
      await updateDisplayName(name.trim());
      await onsaved();
      toast.success('Name saved');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Could not save the name');
    } finally {
      isSaving = false;
    }
  }
</script>

<div class="bg-card flex max-w-md flex-col gap-5 rounded-lg border p-5">
  <div class="flex min-w-0 items-center gap-3">
    <UserAvatar name={user.displayName} url={user.avatarUrl} class="size-14 text-xl" />
    <div class="min-w-0">
      <p class="truncate font-medium">{user.email}</p>
      <p class="text-muted-foreground text-sm">Email and picture come from Google.</p>
    </div>
  </div>

  <form class="flex flex-col gap-2" onsubmit={save}>
    <Label for="display-name">Display name</Label>
    <div class="flex gap-2">
      <Input
        id="display-name"
        bind:value={name}
        autocomplete="nickname"
        aria-invalid={problem !== null}
        aria-describedby="display-name-problem"
      />
      <Button type="submit" disabled={isSaving || isUnchanged || problem !== null}>Save</Button>
    </div>
    <p id="display-name-problem" class="text-destructive min-h-5 text-sm">{problem}</p>
  </form>
</div>
