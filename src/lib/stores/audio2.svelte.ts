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
	/** Filters folded into the header summary (by scrolling, "Perkecil", or the saved choice). */
	filtersCollapsed = $state(false);
}

export const audio2List = new Audio2ListState();

/** Transcript layouts on the episode page. */
export type Audio2TextView = 'full' | 'titles' | 'people';

// Choices the user makes once and expects to stay (saved in localStorage). Applied after hydration
// (`loadAudio2Prefs` in onMount), so the prerendered HTML and the first client render match.
const PREFS_KEY = 'audio2-prefs';
interface Prefs {
	textView: Audio2TextView;
	frame: boolean;
	filtersCollapsed: boolean;
}

export const audio2Prefs = $state<Prefs>({ textView: 'full', frame: false, filtersCollapsed: false });

let prefsLoaded = false;
/** Reads the saved choices once per visit; returns true the first time (when they were just applied). */
export function loadAudio2Prefs() {
	if (prefsLoaded) return false;
	prefsLoaded = true;
	try {
		const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
		if (saved.textView === 'full' || saved.textView === 'titles' || saved.textView === 'people') audio2Prefs.textView = saved.textView;
		if (typeof saved.frame === 'boolean') audio2Prefs.frame = saved.frame;
		if (typeof saved.filtersCollapsed === 'boolean') {
			audio2Prefs.filtersCollapsed = saved.filtersCollapsed;
			audio2List.filtersCollapsed = saved.filtersCollapsed;
		}
	} catch {
		// private mode / corrupt value: keep the defaults
	}
	return true;
}

export function setAudio2Pref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
	audio2Prefs[key] = value;
	try {
		localStorage.setItem(PREFS_KEY, JSON.stringify(audio2Prefs));
	} catch {
		// not saved: still applies for this visit
	}
}
