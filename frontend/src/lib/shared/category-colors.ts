import type { Schemas } from '@billerizer/api-client';

/** The fixed swatches. The type breaks the build when the API adds or drops one. */
export const CATEGORY_COLORS = {
  red: 'bg-red-400',
  orange: 'bg-orange-400',
  amber: 'bg-amber-300',
  green: 'bg-green-400',
  teal: 'bg-teal-400',
  blue: 'bg-blue-400',
  violet: 'bg-violet-400',
  pink: 'bg-pink-400',
  slate: 'bg-slate-400',
} satisfies Record<Schemas['CategoryResponse']['color'], string>;

/** The same swatches for the lines of an SVG. */
export const CATEGORY_STROKES = {
  red: 'stroke-red-400',
  orange: 'stroke-orange-400',
  amber: 'stroke-amber-300',
  green: 'stroke-green-400',
  teal: 'stroke-teal-400',
  blue: 'stroke-blue-400',
  violet: 'stroke-violet-400',
  pink: 'stroke-pink-400',
  slate: 'stroke-slate-400',
} satisfies Record<Schemas['CategoryResponse']['color'], string>;

/** The same swatches for the ring of something that has not happened yet. */
export const CATEGORY_BORDERS = {
  red: 'border-red-400',
  orange: 'border-orange-400',
  amber: 'border-amber-300',
  green: 'border-green-400',
  teal: 'border-teal-400',
  blue: 'border-blue-400',
  violet: 'border-violet-400',
  pink: 'border-pink-400',
  slate: 'border-slate-400',
} satisfies Record<Schemas['CategoryResponse']['color'], string>;
