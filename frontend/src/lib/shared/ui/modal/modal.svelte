<!-- A dialog over the page. Render it only while it should be open. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    /** Escape was pressed. The parent stops rendering the dialog. */
    onclose: () => void;
    children: Snippet;
  }

  let { title, onclose, children }: Props = $props();

  const titleId = $props.id();

  // showModal() brings the focus trap, Escape and the backdrop.
  function open(dialog: HTMLDialogElement) {
    dialog.showModal();
    return () => dialog.close();
  }
</script>

<dialog
  {@attach open}
  {onclose}
  aria-labelledby={titleId}
  class="bg-card text-foreground m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md rounded-lg border p-5 backdrop:bg-black/60"
>
  <h2 id={titleId} class="mb-4 text-base font-semibold">{title}</h2>
  {@render children()}
</dialog>
