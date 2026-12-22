// The shared chip look for choice controls: RadioGroup items, Toggle and ToggleGroup items and the
// search tag chip. A pill at least 44px tall with a primary tint when chosen. The chosen state is
// read from the attributes the bits-ui primitives set (aria-checked for radios and single
// ToggleGroups, aria-pressed for Toggles), so callers pass no state classes.
export const chip =
	'press inline-flex h-auto min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-full border border-border bg-transparent px-4 text-base font-normal wrap-anywhere whitespace-normal text-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-checked:border-primary aria-checked:bg-primary/15 aria-pressed:border-primary aria-pressed:bg-primary/15 data-[state=on]:bg-primary/15';
