import { describe, expect, it } from 'vitest';
import { arrange, COLUMNS, parseLayout, WIDGET_IDS, WIDGETS } from './layout.ts';

const position = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

describe('parseLayout', () => {
  it('gives nothing for a text that is no layout', () => {
    for (const text of [null, '', 'no json', '7', 'null', '{}', '{"stats":{"x":"1"}}']) {
      expect(parseLayout(text)).toBeUndefined();
    }
  });

  it('keeps the known widgets and drops the rest', () => {
    const text = JSON.stringify({ chart: position(0, 2, 9, 10), gone: position(0, 0, 1, 1) });

    expect(parseLayout(text)).toEqual({ chart: position(0, 2, 9, 10) });
  });

  it('holds a widget to its smallest size and inside the grid', () => {
    const text = JSON.stringify({ chart: position(11, 0, 1, 1), recent: position(0, 0, 40, 9) });

    expect(parseLayout(text)).toEqual({
      chart: position(COLUMNS - WIDGETS.chart.minW, 0, WIDGETS.chart.minW, WIDGETS.chart.minH),
      recent: position(0, 0, COLUMNS, 9),
    });
  });
});

describe('arrange', () => {
  it('uses the default positions without a saved layout', () => {
    const layout = arrange(undefined, WIDGET_IDS);

    for (const id of WIDGET_IDS) expect(layout[id]).toEqual(WIDGETS[id].position);
  });

  it('widens the donut when there is no cat', () => {
    const shown = WIDGET_IDS.filter((id) => id !== 'cat');

    expect(arrange(undefined, shown).distribution).toMatchObject({ x: 0, w: 8 });
  });

  it('puts widgets that were not saved below the saved ones', () => {
    const layout = arrange({ chart: position(0, 3, 12, 10) }, WIDGET_IDS);

    expect(layout.chart).toEqual(position(0, 3, 12, 10));
    expect(layout.stats.y).toBe(13);
    expect(layout.cat.y).toBe(13 + layout.stats.h);
  });
});
