import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
import Landmark from '@lucide/svelte/icons/landmark';
import Tags from '@lucide/svelte/icons/tags';
import Upload from '@lucide/svelte/icons/upload';
import UserRound from '@lucide/svelte/icons/user-round';

/** The pages in the sidebar. A new page gets a line here. */
export const NAV_ITEMS = [
  { href: '/', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/import', label: 'Import', icon: Upload },
  { href: '/accounts', label: 'Accounts', icon: Landmark },
  { href: '/categories', label: 'Categories', icon: Tags },
  { href: '/profile', label: 'Profile', icon: UserRound },
] as const;
