// Audio 2 endpoints (contract: masterlu_api/docs/AUDIO2_API.md). Categories are CMS-managed:
// never hardcode their names or ids.
import { api } from './client';
import type {
	Audio2Category,
	Audio2Detail,
	Audio2Episode,
	Audio2EpisodesData,
	Audio2MonthGroup,
	Audio2MonthPage,
	Audio2TimelineData,
	Audio2TimelineEpisode
} from '#lib/types/audio2.js';
import { sortEpisodesData, sortTimelineData } from '#lib/utils/audio2.js';

export const fetchCategories = (f?: typeof fetch) => api<Audio2Category[]>('/audio2/categories', { fetch: f });

// `order=asc`: the API lists oldest first and the timeline defaults to the oldest year. APIs without
// it ignore the param (newest first); sortEpisodesData / sortTimelineData and the oldest-year retry in
// the pages keep the order right either way, and cost nothing when the input is already sorted.
export const fetchEpisodes = (categoryId: number, all: boolean) =>
	api<Audio2EpisodesData>('/audio2/episodes', { query: { category_id: categoryId, all: all ? 1 : 0, order: 'asc' } });

/** year: a number, `null` for the no-year group, or `undefined` for the API default (newest). */
export const fetchTimeline = (year: number | null | undefined, all: boolean, f?: typeof fetch) =>
	api<Audio2TimelineData>('/audio2/timeline', {
		query: { all: all ? 1 : 0, order: 'asc', year: year === undefined ? undefined : year === null ? 'none' : year },
		fetch: f
	});

export const fetchDetail = (id: number | string, f?: typeof fetch) => api<Audio2Detail>(`/audio2/${id}`, { fetch: f });

/** Ids of every episode with a transcript (what gets prerendered and listed in the sitemap). */
export async function listTranscriptEpisodes(f?: typeof fetch) {
	const categories = await api<Audio2Category[]>('/audio2/categories', { fetch: f });
	const out: { id: number; aired_on: string | null }[] = [];
	for (const c of categories.filter((c) => c.episode_with_transcript_count > 0)) {
		const data = await api<Audio2EpisodesData>('/audio2/episodes', { query: { category_id: c.id, all: 0, order: 'asc' }, fetch: f });
		for (const y of data.years) for (const m of y.months) for (const e of m.episodes) if (e.segment_count > 0) out.push({ id: e.id, aired_on: e.aired_on });
	}
	return out;
}

// ---------------- One month at a time ----------------
// VITE_AUDIO2_LAZY=1: GET /api/audio2/v2/episodes | v2/timeline (Rust only) send the year → month index
// plus only the picked month's episodes. Otherwise the legacy lists are fetched whole (cached per
// category / year) and sliced to the same shape, so the page has one code path.
export const AUDIO2_LAZY = import.meta.env.VITE_AUDIO2_LAZY === '1';

/** `undefined` = let the API pick (oldest), `null` = the no-year / no-month group. */
type Period = number | null | undefined;
const periodQuery = (v: Period) => (v === undefined ? undefined : v === null ? 'none' : v);

const legacyCache = new Map<string, Promise<unknown>>();
function cached<T>(key: string, fresh: boolean, load: () => Promise<T>): Promise<T> {
	if (fresh || !legacyCache.has(key)) {
		const p = load();
		legacyCache.set(key, p);
		p.catch(() => legacyCache.delete(key));
	}
	return legacyCache.get(key) as Promise<T>;
}

/** Same fallback as the API: the asked month, else the first month of that year, else the oldest. */
function pickMonth<E>(years: { year: number | null; months: Audio2MonthGroup<E>[] }[], year: Period, month: Period) {
	const y = years.find((g) => g.year === year) ?? years[0];
	const m = y?.months.find((g) => g.month === month) ?? y?.months[0];
	return { y, m };
}

const transcriptIds = (months: Audio2MonthGroup<Audio2Episode>[]) =>
	months.flatMap((m) => m.episodes).filter((e) => e.segment_count > 0).map((e) => e.id);

export interface MonthOptions {
	year?: Period;
	month?: Period;
	/** Skip the legacy cache (refresh). */
	fresh?: boolean;
	fetch?: typeof fetch;
}

export async function fetchCategoryMonth(
	categoryId: number,
	all: boolean,
	{ year, month, fresh = false, fetch: f }: MonthOptions = {}
): Promise<Audio2MonthPage> {
	if (AUDIO2_LAZY) {
		return api<Audio2MonthPage>('/audio2/v2/episodes', {
			query: { category_id: categoryId, all: all ? 1 : 0, year: periodQuery(year), month: periodQuery(month) },
			fetch: f
		});
	}
	const data = await cached(`cat-${categoryId}-${all}`, fresh, async () =>
		sortEpisodesData(
			await api<Audio2EpisodesData>('/audio2/episodes', {
				query: { category_id: categoryId, all: all ? 1 : 0, order: 'asc' },
				fetch: f
			})
		)
	);
	const { y, m } = pickMonth(data.years, year, month);
	return {
		category: data.category,
		years: data.years.map((g) => ({ year: g.year, months: g.months.map((mm) => ({ month: mm.month, count: mm.episodes.length })) })),
		year: y?.year ?? null,
		month: m?.month ?? null,
		episodes: m?.episodes ?? [],
		yearEpisodeIds: y ? transcriptIds(y.months) : []
	};
}

export async function fetchTimelineMonth(
	all: boolean,
	{ year, month, fresh = false, fetch: f }: MonthOptions = {}
): Promise<Audio2MonthPage<Audio2TimelineEpisode>> {
	if (AUDIO2_LAZY) {
		return api<Audio2MonthPage<Audio2TimelineEpisode>>('/audio2/v2/timeline', {
			query: { all: all ? 1 : 0, year: periodQuery(year), month: periodQuery(month) },
			fetch: f
		});
	}
	const load = (y: Period) =>
		cached(`tl-${y === undefined ? 'default' : y}-${all}`, fresh, async () => sortTimelineData(await fetchTimeline(y, all, f)));
	let data: Audio2TimelineData = await load(year);
	// The year is gone (e.g. "show all" switched off) or none was asked and the API opened the newest:
	// open the oldest, like the v2 endpoint.
	const wanted = year !== undefined && data.years.some((g) => g.year === year) ? year : data.years[0]?.year;
	if (wanted !== undefined && wanted !== data.year) data = await load(wanted);
	const { m } = pickMonth([{ year: data.year, months: data.months }], data.year, month);
	return {
		// Legacy lists only know the months of the loaded year: counts elsewhere are unknown (0).
		years: data.years.map((g) => ({
			year: g.year,
			months:
				g.year === data.year
					? data.months.map((mm) => ({ month: mm.month, count: mm.episodes.length }))
					: g.months.map((mm) => ({ month: mm, count: 0 }))
		})),
		year: data.years.length > 0 ? data.year : null,
		month: m?.month ?? null,
		episodes: m?.episodes ?? [],
		yearEpisodeIds: transcriptIds(data.months)
	};
}
