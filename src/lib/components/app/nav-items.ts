import {
	Calendar03Icon,
	Restaurant01Icon,
	Search01Icon,
	FavouriteIcon,
	MoreHorizontalIcon,
	ChartBarLineIcon,
	DiceIcon,
	Tag01Icon,
	DatabaseIcon,
	Logout01Icon
} from '@hugeicons/core-free-icons';
import { de } from '#lib/i18n/de.ts';

export const mainNav = [
	{ href: '/plan', label: de.nav.plan, icon: Calendar03Icon },
	{ href: '/meals', label: de.nav.meals, icon: Restaurant01Icon },
	{ href: '/search', label: de.nav.search, icon: Search01Icon },
	{ href: '/requests', label: de.nav.wishes, icon: FavouriteIcon }
] as const;

export const moreIcon = MoreHorizontalIcon;

export const moreNav = [
	{ href: '/stats', label: de.nav.stats, icon: ChartBarLineIcon },
	{ href: '/surprise', label: de.nav.surprise, icon: DiceIcon },
	{ href: '/tags', label: de.nav.tags, icon: Tag01Icon },
	{ href: '/settings/data', label: de.nav.data, icon: DatabaseIcon }
] as const;

export const logoutIcon = Logout01Icon;
