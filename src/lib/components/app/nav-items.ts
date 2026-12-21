import { de } from '#lib/i18n/de.ts';
import { icons } from './icons.ts';

export const mainNav = [
	{ href: '/plan', label: de.nav.plan, icon: icons.plan },
	{ href: '/meals', label: de.nav.meals, icon: icons.meal },
	{ href: '/search', label: de.nav.search, icon: icons.search },
	{ href: '/requests', label: de.nav.wishes, icon: icons.wish }
] as const;

export const moreIcon = icons.more;

export const moreNav = [
	{ href: '/stats', label: de.nav.stats, icon: icons.stats },
	{ href: '/surprise', label: de.nav.surprise, icon: icons.surprise },
	{ href: '/tags', label: de.nav.tags, icon: icons.tag },
	{ href: '/settings/data', label: de.nav.data, icon: icons.data }
] as const;

export const logoutIcon = icons.logout;
