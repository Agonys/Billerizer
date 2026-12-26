<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import { startSignIn } from './session.ts';

  let isStarting = $state(false);

  async function signIn() {
    isStarting = true;
    try {
      await startSignIn();
    } catch {
      toast.error('Could not reach Google sign-in. Please try again.');
      isStarting = false;
    }
  }
</script>

<!-- Coming back from Google with the back button restores the page as it was. -->
<svelte:window onpageshow={() => (isStarting = false)} />

<Button size="lg" class="w-full" disabled={isStarting} onclick={signIn}>Sign in with Google</Button>
