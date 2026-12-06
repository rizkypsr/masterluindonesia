// Attributes for the self-hosted pictures in static/img (made by scripts/optimize-images.py):
// their real width/height, so the browser reserves the space before the file arrives (no layout
// jumps; section offsets for the "Daftar Menu" scroll stay right), and lazy, async loading.
// Spread it first on an <img>, so attributes written after it (loading="eager") win.
import sizes from '#lib/data/image-sizes.json';

const table: Record<string, number[]> = sizes;

export function imgAttrs(src: string | null | undefined) {
	const size = src ? table[src] : undefined;
	return {
		width: size?.[0],
		height: size?.[1],
		loading: 'lazy' as const,
		decoding: 'async' as const
	};
}
