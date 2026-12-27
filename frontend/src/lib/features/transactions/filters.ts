// The list's filters, sorting and page live in the address, so that reloading and going back work.
// The account is not one of them: the switcher in the sidebar decides it.
import { isDate } from '#lib/shared/dates.ts';

export const PAGE_SIZE = 25;

export interface Filters {
  from: string;
  to: string;
  categoryId: string;
  direction: '' | 'in' | 'out';
  search: string;
  sort: 'bookedOn' | 'amount';
  order: 'asc' | 'desc';
  page: number;
}

export const DEFAULT_FILTERS: Filters = {
  from: '',
  to: '',
  categoryId: '',
  direction: '',
  search: '',
  sort: 'bookedOn',
  order: 'desc',
  page: 1,
};

const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

/** Anything the API would refuse is left out: an address can be typed by hand. */
export function parseFilters(params: URLSearchParams): Filters {
  const read = (name: string) => params.get(name) ?? '';
  const direction = read('direction');
  const page = Number(read('page'));

  return {
    from: isDate(read('from')) ? read('from') : '',
    to: isDate(read('to')) ? read('to') : '',
    categoryId: UUID.test(read('categoryId')) ? read('categoryId') : '',
    direction: direction === 'in' || direction === 'out' ? direction : '',
    search: read('search'),
    sort: read('sort') === 'amount' ? 'amount' : 'bookedOn',
    order: read('order') === 'asc' ? 'asc' : 'desc',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

/** The address of the list with these filters. Defaults are not written into it. */
export function listHref(filters: Filters): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value !== DEFAULT_FILTERS[name as keyof Filters]) params.set(name, String(value));
  }

  return params.size ? `/transactions?${params}` : '/transactions';
}

/** Whether something hides transactions. Sorting and paging don't. */
export function isFiltered({ from, to, categoryId, direction, search }: Filters): boolean {
  return [from, to, categoryId, direction, search].some(Boolean);
}
