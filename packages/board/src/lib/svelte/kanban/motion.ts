/*
 * What the board's motion reads from the page: whether the person asked for less of it, and
 * the durations and the curve the stylesheet names.
 */

/** True where the person asked for less motion: the board then changes at once. */
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A duration the stylesheet names (`--kb-dur-base`), in ms. */
export function ms(node: Element, name: string, fallback: number): number {
	const raw = getComputedStyle(node).getPropertyValue(name).trim();
	const n = parseFloat(raw);
	if (!Number.isFinite(n)) return fallback;
	return raw.endsWith('ms') ? n : n * 1000;
}

/** The board's one curve (`--kb-ease-settle`). */
export function settle(node: Element): string {
	return getComputedStyle(node).getPropertyValue('--kb-ease-settle').trim() || 'ease-out';
}
