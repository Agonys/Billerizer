// How a category of a chart looks, the two groups that are not categories included.
import type { Schemas } from '@billerizer/api-client';
import { CATEGORY_COLORS, CATEGORY_STROKES } from '#lib/shared/category-colors.ts';

type Category = Pick<Schemas['CategoryShareResponse'], 'key' | 'name' | 'color'>;

export function describeCategory({ key, name, color }: Category) {
  if (key === 'rest') {
    return { label: 'Others', fill: 'bg-neutral-500', stroke: 'stroke-neutral-500' };
  }
  if (name === null || color === null) {
    return { label: 'Uncategorised', fill: 'bg-neutral-300', stroke: 'stroke-neutral-300' };
  }

  return { label: name, fill: CATEGORY_COLORS[color], stroke: CATEGORY_STROKES[color] };
}
