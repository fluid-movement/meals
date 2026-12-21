// WCAG contrast from the theme tokens in src/routes/layout.css. A tiny oklch -> sRGB converter
// (CSS Color 4 matrices), enough to check the palette without a colour dependency.
import { readFileSync } from 'node:fs';

/** Gamma-encoded sRGB, each channel 0..1, plus alpha. */
export type Rgba = { r: number; g: number; b: number; a: number };

export type Theme = Record<string, string>;

/** The custom properties of the `:root` and `.dark` blocks of a stylesheet. */
export function readThemes(cssPath: string): { light: Theme; dark: Theme } {
	const css = readFileSync(cssPath, 'utf8');
	const block = (selector: string): Theme => {
		const match = css.match(new RegExp(`(?:^|\\n)${selector}\\s*\\{([^}]*)\\}`));
		if (!match) throw new Error(`no ${selector} block in ${cssPath}`);
		const vars: Theme = {};
		for (const [, name, value] of match[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
			vars[name] = value.trim();
		}
		return vars;
	};
	return { light: block(':root'), dark: block('\\.dark') };
}

/** Parses `oklch(L C H)` or `oklch(L C H / A%)` into gamma-encoded sRGB (clamped to gamut). */
export function oklchToRgba(value: string): Rgba {
	const match = value.match(
		/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/
	);
	if (!match) throw new Error(`not an oklch colour: ${value}`);
	const l = Number(match[1]) / (match[2] ? 100 : 1);
	const c = Number(match[3]);
	const h = (Number(match[4]) * Math.PI) / 180;
	const a = match[5] === undefined ? 1 : Number(match[5]) / (match[6] ? 100 : 1);

	const labA = c * Math.cos(h);
	const labB = c * Math.sin(h);
	const l_ = (l + 0.3963377774 * labA + 0.2158037573 * labB) ** 3;
	const m_ = (l - 0.1055613458 * labA - 0.0638541728 * labB) ** 3;
	const s_ = (l - 0.0894841775 * labA - 1.291485548 * labB) ** 3;
	const linear = [
		4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
		-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
		-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_
	];
	const [r, g, b] = linear.map((x) => {
		const v = Math.min(1, Math.max(0, x));
		return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
	});
	return { r, g, b, a };
}

/** Resolves a token (`primary`) of a theme to a colour. */
export function token(theme: Theme, name: string): Rgba {
	const value = theme[name];
	if (!value) throw new Error(`no --${name} in theme`);
	return oklchToRgba(value);
}

/** `colour` at `alpha` (Tailwind's `/NN` modifier) painted over an opaque `under`. */
export function over(colour: Rgba, under: Rgba, alpha = 1): Rgba {
	const a = colour.a * alpha;
	const mix = (top: number, bottom: number) => top * a + bottom * (1 - a);
	return { r: mix(colour.r, under.r), g: mix(colour.g, under.g), b: mix(colour.b, under.b), a: 1 };
}

function luminance({ r, g, b }: Rgba): number {
	const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
	return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2 contrast ratio of two opaque colours. */
export function contrast(a: Rgba, b: Rgba): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}
