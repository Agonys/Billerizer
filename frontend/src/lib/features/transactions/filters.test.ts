import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, isFiltered, listHref, parseFilters } from './filters.ts';

const parse = (query: string) => parseFilters(new URLSearchParams(query));

describe('parseFilters', () => {
  it('drops what the API would refuse', () => {
    const query = 'from=2026-02-31&categoryId=food&direction=up&sort=title&page=-2';

    expect(parse(query)).toEqual(DEFAULT_FILTERS);
  });
});

describe('listHref', () => {
  it('leaves the defaults out', () => {
    expect(listHref(DEFAULT_FILTERS)).toBe('/transactions');
  });

  it('can be read back', () => {
    const filters = { ...DEFAULT_FILTERS, search: 'a & b', direction: 'out' as const, page: 3 };

    expect(parse(listHref(filters).split('?')[1] ?? '')).toEqual(filters);
  });
});

describe('isFiltered', () => {
  it('ignores sorting and paging', () => {
    expect(isFiltered({ ...DEFAULT_FILTERS, sort: 'amount', page: 2 })).toBe(false);
    expect(isFiltered({ ...DEFAULT_FILTERS, search: 'rent' })).toBe(true);
  });
});
