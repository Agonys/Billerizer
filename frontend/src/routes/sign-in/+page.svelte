<script lang="ts">
  import { page } from '$app/state';
  import { signInErrorMessage } from '#lib/features/auth/sign-in-error.ts';
  import SignInButton from '#lib/features/auth/sign-in-button.svelte';

  const error = $derived(signInErrorMessage(page.url.searchParams.get('error')));
</script>

<svelte:head>
  <title>Sign in · Billerizer</title>
</svelte:head>

<main class="flex min-h-dvh items-center justify-center p-4">
  <div class="bg-card flex w-full max-w-xs flex-col items-center gap-5 rounded-lg border p-6">
    <img src="/logo.svg" alt="" class="size-12" />
    <h1 class="text-base font-bold tracking-[0.2em]">BILLERIZER</h1>
    {#if error}
      <p role="alert" class="text-destructive text-center text-sm">{error}</p>
    {/if}
    <SignInButton />
  </div>
</main>
