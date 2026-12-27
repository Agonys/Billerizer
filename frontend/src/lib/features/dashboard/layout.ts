// Where the widgets of the dashboard sit, and how that is remembered in the browser.
// A new widget needs an entry here and a snippet of the same name on the dashboard page.

/** The grid the positions are measured in. A row is this high, with the gap below it. */
export const COLUMNS = 12;
export const ROW_HEIGHT = 44;
export const GAP = 16;

export interface Position {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Widget {
  /** Shown on the handle while the layout is edited. */
  title: string;
  /** Where it is until it is moved. */
  position: Position;
  /** The smallest size it is still readable at. */
  minW: number;
  minH: number;
}

// In the order in which a narrow screen shows them.
export const WIDGETS = {
  stats: { title: 'Overview cards', position: { x: 0, y: 0, w: 12, h: 5 }, minW: 10, minH: 5 },
  chart: { title: 'Spending chart', position: { x: 0, y: 5, w: 8, h: 10 }, minW: 5, minH: 9 },
  cat: { title: 'Cheetos', position: { x: 0, y: 15, w: 4, h: 9 }, minW: 4, minH: 9 },
  distribution: {
    title: 'Distribution',
    position: { x: 4, y: 15, w: 4, h: 12 },
    minW: 3,
    minH: 10,
  },
  calendar: { title: 'Calendar', position: { x: 8, y: 5, w: 4, h: 16 }, minW: 4, minH: 14 },
  recent: { title: 'Recent', position: { x: 8, y: 21, w: 4, h: 9 }, minW: 3, minH: 7 },
} satisfies Record<string, Widget>;

export type WidgetId = keyof typeof WIDGETS;
export const WIDGET_IDS = Object.keys(WIDGETS) as WidgetId[];

export type Layout = Record<WidgetId, Position>;
/** What was saved: it can lack widgets that were added to the app since. */
export type SavedLayout = Partial<Layout>;

const storageKey = (userId: string) => `billerizer.dashboard-layout.${userId}`;

function isPosition(value: unknown): value is Position {
  if (typeof value !== 'object' || value === null) return false;
  return ['x', 'y', 'w', 'h'].every((key) => {
    const number: unknown = Reflect.get(value, key);
    return Number.isInteger(number) && Number(number) >= 0;
  });
}

/** Keeps what still makes sense of a stored text. Undefined if that is nothing. */
export function parseLayout(text: string | null): SavedLayout | undefined {
  let stored: unknown;
  try {
    stored = JSON.parse(text ?? 'null');
  } catch {
    return undefined;
  }
  if (typeof stored !== 'object' || stored === null) return undefined;

  const layout: SavedLayout = {};
  for (const id of WIDGET_IDS) {
    const position: unknown = Reflect.get(stored, id);
    if (!isPosition(position)) continue;

    const { minW, minH } = WIDGETS[id];
    const w = Math.min(COLUMNS, Math.max(minW, position.w));
    const x = Math.min(position.x, COLUMNS - w);
    layout[id] = { x, y: position.y, w, h: Math.max(minH, position.h) };
  }
  return Object.keys(layout).length > 0 ? layout : undefined;
}

/**
 * The position of every widget: the saved one, else the default. A widget that the saved layout
 * does not know goes below all the others, so it moves none of them.
 */
export function arrange(saved: SavedLayout | undefined, shown: readonly WidgetId[]): Layout {
  const layout = Object.fromEntries(
    WIDGET_IDS.map((id) => [id, { ...WIDGETS[id].position }]),
  ) as Layout;

  if (!saved) {
    // Without the cat, the donut takes the whole row.
    if (!shown.includes('cat')) {
      const { cat, distribution } = layout;
      layout.distribution = { ...distribution, x: cat.x, w: cat.w + distribution.w };
    }
    return layout;
  }

  let bottom = Math.max(0, ...Object.values(saved).map(({ y, h }) => y + h));
  for (const id of WIDGET_IDS) {
    const position = saved[id];
    if (position) {
      layout[id] = position;
    } else {
      layout[id] = { ...layout[id], y: bottom };
      bottom += layout[id].h;
    }
  }
  return layout;
}

// A browser can refuse storage, in a private window for one. The layout then lasts until reload.
export function readLayout(userId: string): SavedLayout | undefined {
  try {
    return parseLayout(localStorage.getItem(storageKey(userId)));
  } catch {
    return undefined;
  }
}

export function writeLayout(userId: string, layout: SavedLayout | undefined): void {
  try {
    if (layout) localStorage.setItem(storageKey(userId), JSON.stringify(layout));
    else localStorage.removeItem(storageKey(userId));
  } catch {
    // Nothing to do: see above.
  }
}
