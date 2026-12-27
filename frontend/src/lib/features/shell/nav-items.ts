import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
import Landmark from '@lucide/svelte/icons/landmark';
import CalendarClock from '@lucide/svelte/icons/calendar-clock';
import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
import Tags from '@lucide/svelte/icons/tags';
import Upload from '@lucide/svelte/icons/upload';

/** The pages in the sidebar. A new page gets a line here. The profile is in the top bar. */
export const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/recurring-payments', label: 'Recurring', icon: CalendarClock },
  { href: '/import', label: 'Import', icon: Upload },
  { href: '/accounts', label: 'Accounts', icon: Landmark },
  { href: '/categories', label: 'Categories', icon: Tags },
] as const;
