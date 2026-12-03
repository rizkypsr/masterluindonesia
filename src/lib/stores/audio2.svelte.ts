// Audio list filters, kept at module level so going back from a detail page restores the same spot.
export type Audio2View = 'category' | 'timeline';

class Audio2ListState {
	view = $state<Audio2View>('timeline');
	showAll = $state(false);
	categoryId = $state<number | null>(null);
	// `undefined` = not chosen yet (pick the first), `null` = the "Tanpa tahun" / "Tanpa bulan" group.
	year = $state<number | null | undefined>(undefined);
	month = $state<number | null | undefined>(undefined);
	tlYear = $state<number | null | undefined>(undefined);
	tlMonth = $state<number | null | undefined>(undefined);
}

export const audio2List = new Audio2ListState();

/** Transcript layout on the detail: all text, or per caller with folded segments. */
export const audio2Detail = $state({ viewMode: 'all' as 'all' | 'caller' });
