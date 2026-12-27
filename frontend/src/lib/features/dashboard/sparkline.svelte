<!-- The shape of a few values, without axes or figures. -->
<script lang="ts">
  interface Props {
    values: number[];
    /** A text colour: the line takes it. */
    class?: string;
    label: string;
    /** Starts the height at zero, so that a small change stays small. */
    isFromZero?: boolean;
  }

  let { values, class: className, label, isFromZero = false }: Props = $props();

  const points = $derived.by(() => {
    const low = Math.min(...values, ...(isFromZero ? [0] : []));
    const spread = Math.max(...values) - low;
    return values.map((value, index) => ({
      x: (index / (values.length - 1)) * 100,
      // A flat line runs through the middle.
      y: spread === 0 ? 16 : 29 - ((value - low) / spread) * 26,
    }));
  });

  // Curves that leave and arrive level, so they never swing past a value.
  const path = $derived(
    points
      .map(({ x, y }, index) => {
        const before = points[index - 1];
        if (!before) return `M${x} ${y}`;
        const middle = (before.x + x) / 2;
        return `C${middle} ${before.y} ${middle} ${y} ${x} ${y}`;
      })
      .join(' '),
  );
  const last = $derived(points.at(-1));
</script>

<div class={['relative mr-1 h-8', className]} role="img" aria-label={label}>
  {#if points.length > 1 && last}
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      class="absolute inset-0 size-full overflow-visible"
    >
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <span
      class="absolute size-1.5 -translate-1/2 rounded-full bg-current"
      style:left="{last.x}%"
      style:top="{(last.y / 32) * 100}%"
    ></span>
  {/if}
</div>
