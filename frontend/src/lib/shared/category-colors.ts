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
