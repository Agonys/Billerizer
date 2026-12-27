<!--
  The widgets of the dashboard on a grid. They can be dragged and resized while the layout is
  edited. A narrow window shows them below each other, at whatever height they need.
-->
<script lang="ts">
  import GripVertical from '@lucide/svelte/icons/grip-vertical';
  import { GridStack } from 'gridstack';
  import 'gridstack/dist/gridstack.min.css';
  import { type Snippet, untrack } from 'svelte';
  import {
    arrange,
    COLUMNS,
    GAP,
    readLayout,
    ROW_HEIGHT,
    type SavedLayout,
    WIDGET_IDS,
    type WidgetId,
    WIDGETS,
    writeLayout,
  } from './layout.ts';

  interface Props {
    /** Whose layout it is. */
    userId: string;
    /** One for each widget. Undefined leaves the widget out. */
    widgets: Record<WidgetId, Snippet | undefined>;
    isEditing: boolean;
    /** Set by the grid: too narrow to edit the layout. */
    isNarrow?: boolean;
  }

  let { userId, widgets, isEditing, isNarrow = $bindable(false) }: Props = $props();

  // Below this the columns are too slim for the widgets.
  const NARROW_WIDTH = 960;

  let grid = $state.raw<GridStack>();
  let width = $state(0);
  let saved: SavedLayout | undefined = untrack(() => readLayout(userId));
  const shown = $derived(WIDGET_IDS.filter((id) => widgets[id]));

  $effect(() => {
    isNarrow = width > 0 && width < NARROW_WIDTH;
  });

  $effect(() => {
    grid?.setStatic(!isEditing || isNarrow);
  });

  // Without a saved layout, the default one depends on which widgets there are.
  $effect(() => {
    const ids = shown;
    untrack(() => apply(ids));
  });

  function apply(ids: readonly WidgetId[]) {
    const layout = arrange(saved, ids);
    grid?.load(
      ids.map((id) => ({ id, ...layout[id] })),
      false,
    );
  }

  function save() {
    if (!grid || !isEditing) return;

    // A widget that is not shown right now keeps its place.
    const next: SavedLayout = { ...saved };
    for (const { id, x = 0, y = 0, w = 1, h = 1 } of grid.engine.nodes) {
      next[id as WidgetId] = { x, y, w, h };
    }
    saved = next;
    writeLayout(userId, saved);
  }

  /** Back to the default layout, and forgets the saved one. */
  export function reset() {
    saved = undefined;
    apply(shown);
    // Placing the widgets has saved them again.
    saved = undefined;
    writeLayout(userId, undefined);
  }

  function createGrid(element: HTMLElement) {
    const created = GridStack.init(
      {
        column: COLUMNS,
        cellHeight: ROW_HEIGHT,
        margin: GAP / 2,
        handle: '.widget-handle',
        resizable: { handles: 'all' },
        alwaysShowResizeHandle: true,
        staticGrid: true,
        // `place` adds the widgets, with their positions.
        auto: false,
      },
      element,
    );
    // Null only without an element, which there is.
    if (!created) return;
    created.on('change', save);
    grid = created;

    return () => {
      created.destroy(false);
      grid = undefined;
    };
  }

  /** Hands a widget to the grid once both are there. */
  const place = (id: WidgetId) => (element: HTMLElement) => {
    const current = grid;
    if (!current) return;

    const { minW, minH } = WIDGETS[id];
    const position = untrack(() => arrange(saved, shown)[id]);
    current.makeWidget(element, { id, minW, minH, ...position });

    return () => current.removeWidget(element, false, false);
  };
</script>

<div bind:clientWidth={width}>
  <!-- The gap is around each widget, so the outer half of it is taken back here. -->
  <div
    class={['grid-stack', isNarrow ? 'is-narrow' : '-m-2', isEditing && 'is-editing']}
    {@attach createGrid}
  >
    <!-- The grid moves the elements around; `order` keeps the narrow order the same. -->
    {#each shown as id, index (id)}
      <div class="grid-stack-item" style:order={index} {@attach place(id)}>
        <div class="grid-stack-item-content">
          {#if isEditing && !isNarrow}
            <div class="widget-handle">
              <GripVertical class="size-3.5" />
              {WIDGETS[id].title}
            </div>
          {/if}
          <!-- Nothing inside reacts while the layout is edited. -->
          <div class="h-full" inert={isEditing && !isNarrow}>
            {@render widgets[id]?.()}
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  /* A widget fills its cell, and scrolls inside itself if it has to. */
  .grid-stack :global(.grid-stack-item-content) {
    overflow: hidden;
  }

  /* Lets a widget ask how high its cell is. Narrow cells are as high as their content. */
  .grid-stack:not(.is-narrow) :global(.grid-stack-item-content) {
    container: widget / size;
  }

  .is-editing :global(.grid-stack-item-content) {
    border-radius: 0.75rem;
    outline: 1px dashed var(--primary);
    outline-offset: 2px;
  }

  .widget-handle {
    position: absolute;
    /* Below the strip that resizes from the top. */
    top: 0.5rem;
    left: 50%;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    translate: -50% 0;
    padding: 0 0.625rem;
    border-radius: 0.5rem;
    background: var(--primary);
    color: var(--primary-foreground);
    font-size: 0.6875rem;
    line-height: 1.125rem;
    font-weight: 700;
    white-space: nowrap;
    cursor: move;
    user-select: none;
    touch-action: none;
  }

  /*
   * Resizing. A widget's edge sits half the gap inside its cell, so a strip as wide as the gap,
   * from the cell's side, lies across it: it covers the whole edge without being clipped.
   */
  .grid-stack :global(.grid-stack-item > .ui-resizable-handle) {
    width: 1rem;
    height: 1rem;
    background-image: none;
    transform: none;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-n, .ui-resizable-s)) {
    left: 1.5rem;
    right: 1.5rem;
    width: auto;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-e, .ui-resizable-w)) {
    top: 1.5rem;
    bottom: 1.5rem;
    height: auto;
  }

  .grid-stack
    :global(
      .grid-stack-item > :is(.ui-resizable-ne, .ui-resizable-nw, .ui-resizable-se, .ui-resizable-sw)
    ) {
    width: 1.5rem;
    height: 1.5rem;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-n, .ui-resizable-ne, .ui-resizable-nw)) {
    top: 0;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-s, .ui-resizable-se, .ui-resizable-sw)) {
    bottom: 0;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-w, .ui-resizable-nw, .ui-resizable-sw)) {
    left: 0;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-e, .ui-resizable-ne, .ui-resizable-se)) {
    right: 0;
  }

  /* What shows: a mark on each corner, and the edge under the pointer. */
  .grid-stack :global(.grid-stack-item > .ui-resizable-handle::after) {
    content: '';
    position: absolute;
    border-radius: 0.25rem;
    background: var(--primary);
  }

  .grid-stack
    :global(
      .grid-stack-item
        > :is(.ui-resizable-ne, .ui-resizable-nw, .ui-resizable-se, .ui-resizable-sw)::after
    ) {
    inset: 0.125rem;
    margin: auto;
    width: 0.75rem;
    height: 0.75rem;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-n, .ui-resizable-s)::after) {
    inset: 0.375rem 0;
    opacity: 0;
  }

  .grid-stack :global(.grid-stack-item > :is(.ui-resizable-e, .ui-resizable-w)::after) {
    inset: 0 0.375rem;
    opacity: 0;
  }

  .grid-stack :global(.grid-stack-item > .ui-resizable-handle:hover::after) {
    opacity: 1;
  }

  .grid-stack :global(.grid-stack-placeholder > .placeholder-content) {
    border: 2px dashed var(--primary);
    border-radius: 0.75rem;
    background: color-mix(in srgb, var(--primary) 12%, transparent);
  }

  /* Narrow: the grid steps aside and the widgets follow each other. */
  .is-narrow {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    height: auto !important;
    min-height: 0 !important;
  }

  .is-narrow > :global(.grid-stack-item),
  .is-narrow > :global(.grid-stack-item > .grid-stack-item-content) {
    position: static !important;
    width: 100% !important;
    height: auto !important;
  }
</style>
