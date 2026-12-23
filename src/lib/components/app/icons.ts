// One lucide icon per concept, so the same thing looks the same everywhere.
import type { Component } from 'svelte';
import type { LucideProps } from '@lucide/svelte';
import ArchiveIcon from '@lucide/svelte/icons/archive';
import ArchiveRestoreIcon from '@lucide/svelte/icons/archive-arrow-up';
import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
import ArrowUpDownIcon from '@lucide/svelte/icons/arrow-up-down';
import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
import BanIcon from '@lucide/svelte/icons/ban';
import BoldIcon from '@lucide/svelte/icons/bold';
import BookOpenIcon from '@lucide/svelte/icons/book-open';
import CalendarCheckIcon from '@lucide/svelte/icons/calendar-check';
import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
import CalendarPlusIcon from '@lucide/svelte/icons/calendar-plus';
import ChartColumnIcon from '@lucide/svelte/icons/chart-column';
import CheckIcon from '@lucide/svelte/icons/check';
import ChefHatIcon from '@lucide/svelte/icons/chef-hat';
import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
import ClipboardPasteIcon from '@lucide/svelte/icons/clipboard-paste';
import ClockIcon from '@lucide/svelte/icons/clock';
import CookieIcon from '@lucide/svelte/icons/cookie';
import CookingPotIcon from '@lucide/svelte/icons/cooking-pot';
import CopyIcon from '@lucide/svelte/icons/copy';
import CroissantIcon from '@lucide/svelte/icons/croissant';
import DatabaseBackupIcon from '@lucide/svelte/icons/database-backup';
import DatabaseIcon from '@lucide/svelte/icons/database';
import DicesIcon from '@lucide/svelte/icons/dices';
import DownloadIcon from '@lucide/svelte/icons/download';
import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
import EllipsisVerticalIcon from '@lucide/svelte/icons/ellipsis-vertical';
import EyeIcon from '@lucide/svelte/icons/eye';
import FlameIcon from '@lucide/svelte/icons/flame';
import FolderIcon from '@lucide/svelte/icons/folder';
import ForwardIcon from '@lucide/svelte/icons/forward';
import HandHeartIcon from '@lucide/svelte/icons/hand-heart';
import Heading2Icon from '@lucide/svelte/icons/heading-2';
import Heading3Icon from '@lucide/svelte/icons/heading-3';
import HeartCrackIcon from '@lucide/svelte/icons/heart-crack';
import HeartIcon from '@lucide/svelte/icons/heart';
import HistoryIcon from '@lucide/svelte/icons/rotate-ccw-clock';
import ItalicIcon from '@lucide/svelte/icons/italic';
import LinkIcon from '@lucide/svelte/icons/link';
import ListIcon from '@lucide/svelte/icons/list';
import ListOrderedIcon from '@lucide/svelte/icons/list-ordered';
import LogOutIcon from '@lucide/svelte/icons/log-out';
import MergeIcon from '@lucide/svelte/icons/merge';
import MinusIcon from '@lucide/svelte/icons/minus';
import MonitorIcon from '@lucide/svelte/icons/monitor';
import MoonIcon from '@lucide/svelte/icons/moon';
import PencilIcon from '@lucide/svelte/icons/pencil';
import PlusIcon from '@lucide/svelte/icons/plus';
import SaladIcon from '@lucide/svelte/icons/salad';
import SearchIcon from '@lucide/svelte/icons/search';
import SearchXIcon from '@lucide/svelte/icons/search-x';
import ServerCrashIcon from '@lucide/svelte/icons/server-crash';
import ShuffleIcon from '@lucide/svelte/icons/shuffle';
import SlidersIcon from '@lucide/svelte/icons/sliders-horizontal';
import SoupIcon from '@lucide/svelte/icons/soup';
import SparklesIcon from '@lucide/svelte/icons/sparkles';
import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
import SunIcon from '@lucide/svelte/icons/sun';
import TagIcon from '@lucide/svelte/icons/tag';
import TrashIcon from '@lucide/svelte/icons/trash';
import TriangleIcon from '@lucide/svelte/icons/triangle-exclamation-point';
import TrophyIcon from '@lucide/svelte/icons/trophy';
import UploadIcon from '@lucide/svelte/icons/upload';
import UsersIcon from '@lucide/svelte/icons/users';
import UtensilsCrossedIcon from '@lucide/svelte/icons/utensils-crossed';
import XIcon from '@lucide/svelte/icons/x';
import type { PlanSlot } from '#lib/plan-view.ts';

export type IconComponent = Component<LucideProps>;

export const icons = {
	// Areas (nav, headings, placeholders)
	plan: CalendarDaysIcon,
	meal: UtensilsCrossedIcon,
	search: SearchIcon,
	filter: SlidersIcon,
	wish: HandHeartIcon,
	like: HeartIcon,
	more: EllipsisIcon,
	rowMenu: EllipsisVerticalIcon,
	stats: ChartColumnIcon,
	surprise: DicesIcon,
	tag: TagIcon,
	category: FolderIcon,
	data: DatabaseIcon,
	backup: DatabaseBackupIcon,
	logout: LogOutIcon,
	// Error page
	notFound: SearchXIcon,
	serverError: ServerCrashIcon,
	problem: TriangleIcon,
	// Theme choice
	themeLight: SunIcon,
	themeDark: MoonIcon,
	themeSystem: MonitorIcon,
	brand: ChefHatIcon,
	suggestion: SparklesIcon,
	// Meal facts
	effort: FlameIcon,
	time: ClockIcon,
	cook: CookingPotIcon,
	cookPerson: ChefHatIcon,
	servings: UsersIcon,
	book: BookOpenIcon,
	link: LinkIcon,
	note: StickyNoteIcon,
	history: HistoryIcon,
	// Notes editor (a link there is `link`)
	heading: Heading2Icon,
	subheading: Heading3Icon,
	bold: BoldIcon,
	italic: ItalicIcon,
	bulletList: ListIcon,
	orderedList: ListOrderedIcon,
	// Stats tiles
	mostEaten: TrophyIcon,
	variety: ShuffleIcon,
	forgotten: HeartCrackIcon,
	// Plan
	today: SunIcon,
	schedule: CalendarPlusIcon,
	scheduled: CalendarCheckIcon,
	move: ForwardIcon,
	duplicate: CopyIcon,
	moveUp: ArrowUpIcon,
	moveDown: ArrowDownIcon,
	prev: ChevronLeftIcon,
	next: ChevronRightIcon,
	back: ArrowLeftIcon,
	expand: ChevronDownIcon,
	empty: MinusIcon,
	// Actions
	add: PlusIcon,
	remove: XIcon,
	edit: PencilIcon,
	delete: TrashIcon,
	merge: MergeIcon,
	swap: ArrowUpDownIcon,
	archive: ArchiveIcon,
	restore: ArchiveRestoreIcon,
	paste: ClipboardPasteIcon,
	exclude: BanIcon,
	confirm: CheckIcon,
	preview: EyeIcon,
	download: DownloadIcon,
	upload: UploadIcon
} satisfies Record<string, IconComponent>;

export const slotIcons: Record<PlanSlot, IconComponent> = {
	breakfast: CroissantIcon,
	lunch: SaladIcon,
	dinner: SoupIcon,
	snack: CookieIcon
};
