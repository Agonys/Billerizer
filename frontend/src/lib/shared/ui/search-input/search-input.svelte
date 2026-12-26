<!-- Reports what was typed once the typing pauses. -->
<script lang="ts">
  import { Input } from '#lib/shared/ui/input/index.ts';

  interface Props {
    /** The search in effect. */
    value: string;
    label: string;
    onsearch: (text: string) => void;
    class?: string;
  }

  let { value, label, onsearch, class: className }: Props = $props();

  let text = $state('');
  let sent: string | undefined;
  let timer: ReturnType<typeof setTimeout>;

  // Follows `value` only when it changed from outside, such as by "Clear". Our own search comes back
  // late, and must not undo what was typed in the meantime.
  $effect.pre(() => {
    if (value === sent) return;
    sent = value;
    text = value;
  });

  // A search still waiting must not fire after leaving the page.
  $effect(() => () => clearTimeout(timer));

  function wait() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      sent = text;
      onsearch(text);
    }, 300);
  }
</script>

<Input
  type="search"
  placeholder={label}
  aria-label={label}
  class={className}
  bind:value={text}
  oninput={wait}
/>
