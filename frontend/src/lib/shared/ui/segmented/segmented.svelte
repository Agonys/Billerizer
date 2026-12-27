<!-- A few choices side by side, one of them chosen. -->
<script lang="ts" generics="Value extends string">
  interface Props {
    /** Says what is being chosen, to a screen reader. */
    label: string;
    options: readonly { value: Value; label: string }[];
    value: Value;
  }

  let { label, options, value = $bindable() }: Props = $props();
</script>

<div class="flex flex-wrap gap-0.5" role="group" aria-label={label}>
  {#each options as option (option.value)}
    <button
      type="button"
      class="text-muted-foreground hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground rounded-md px-2.5 py-1 text-xs aria-pressed:font-semibold"
      aria-pressed={value === option.value}
      onclick={() => (value = option.value)}
    >
      {option.label}
    </button>
  {/each}
</div>
