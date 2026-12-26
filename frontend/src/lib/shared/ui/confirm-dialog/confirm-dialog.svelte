<!-- Asks before deleting something or undoing it. Render it only while it should be open. -->
<script lang="ts">
  import { errorMessage } from '#lib/shared/api/error-message.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import Modal from '#lib/shared/ui/modal/modal.svelte';

  interface Props {
    title: string;
    message: string;
    /** What the button that goes ahead says. */
    confirmLabel?: string;
    /** Does it and reloads what showed it. */
    onconfirm: () => Promise<void>;
    onclose: () => void;
  }

  let { title, message, confirmLabel = 'Delete', onconfirm, onclose }: Props = $props();

  let isBusy = $state(false);
  let problem = $state<string | null>(null);

  async function confirm() {
    isBusy = true;
    try {
      await onconfirm();
      onclose();
    } catch (error) {
      problem = errorMessage(error, 'That did not work. Try again.');
      isBusy = false;
    }
  }
</script>

<Modal {title} {onclose}>
  <p class="text-muted-foreground text-sm break-words">{message}</p>
  {#if problem}
    <p role="alert" class="text-destructive mt-2 text-sm">{problem}</p>
  {/if}
  <div class="mt-5 flex justify-end gap-2">
    <Button variant="ghost" onclick={onclose}>Cancel</Button>
    <Button variant="destructive" disabled={isBusy} onclick={confirm}>
      {confirmLabel}
    </Button>
  </div>
</Modal>
