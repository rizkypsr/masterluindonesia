// Audio 2 scoped search. Two backends, picked by VITE_SEARCH_V2:
// - "1": GET /api/v2/search (Rust only, masterlu_api/docs/SEARCH_V2_API.md). Filters by year /
//   category / episode, every word required (prefix match), HTML snippet with <mark>.
// - otherwise: the legacy POST /api/search (Node), scoped by episode ids. Production keeps this until
//   the gateway forwards /api/v2/search to Rust.
import { api } from './client';
import type { SearchItem, SearchRequestBody, SearchV2Data } from '#lib/types/search.js';

export const SEARCH_V2 = import.meta.env.VITE_SEARCH_V2 === '1';

export const postSearch = (body: SearchRequestBody) => api<SearchItem[]>('/search', { method: 'POST', body });

/** Where to search. `yearEpisodeIds` is only used by the legacy API (it has no year filter). */
export type AudioSearchScope =
	| { category: number }
	| { year: number | null; yearEpisodeIds: number[] }
	| { episode: number };

const PER_PAGE = 30;

/** v2 row → the row shape SearchResults renders (snippet is already escaped + highlighted). */
const fromV2 = (i: SearchV2Data['items'][number]): SearchItem => ({
	id: i.id,
	header_id: i.episode.id,
	title: i.episode.title,
	detail: i.snippet,
	full_detail: '',
	timestamp: i.timestamp,
	timestamp_formatted: i.timestamp_formatted,
	type: 'audio2',
	audio_source: 'audio2',
	audio2: { id: i.episode.id, title: i.episode.title, category: i.episode.category },
	caller: i.caller ?? undefined,
	caller_label: i.caller_label ?? undefined,
	segment_title_plain: i.title,
	aired_on: i.episode.aired_on,
	category: i.episode.category
});

export async function searchAudio(keyword: string, scope: AudioSearchScope): Promise<SearchItem[]> {
	if (SEARCH_V2) {
		const query: Record<string, string | number | undefined> = { q: keyword, per_page: PER_PAGE };
		if ('category' in scope) query.category = scope.category;
		// "none" = only episodes without a year (the "Tanpa tahun" group).
		else if ('year' in scope) query.year = scope.year ?? 'none';
		else query.episode = scope.episode;
		const data = await api<SearchV2Data>('/v2/search', { query });
		return data.items.map(fromV2);
	}
	const audio =
		'category' in scope
			? { category_ids: [scope.category] }
			: 'year' in scope
				? { audio_ids: scope.yearEpisodeIds }
				: { audio_ids: [scope.episode] };
	if (audio.audio_ids?.length === 0) return []; // no episode with text in this year
	return postSearch({ keyword, page: 1, paginate: PER_PAGE, selectedCategory: ['Audio'], selected_nodes: { audio } });
}
