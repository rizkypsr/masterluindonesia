// Subset of the search row shape used by the Audio 2 scoped searches (POST /api/search).
export interface SearchItem {
	id: number;
	header_id: string | number;
	title: string;
	detail: string;
	full_detail: string;
	timestamp: number;
	type: string;
	timestamp_formatted?: string;
	audio_source?: 'audio' | 'audio2';
	audio2?: { id: number; title: string; category: { id: number; title: string } } | null;
	caller?: number;
	caller_label?: string;
	code?: string | null;
	segment_title?: string | null;
	segment_title_plain?: string | null;
	aired_on?: string | null;
	category?: { id: number; title: string } | null;
	description_wa?: string;
}

/** GET /api/v2/search data (masterlu_api/docs/SEARCH_V2_API.md). */
export interface SearchV2Data {
	total: number;
	page: number;
	per_page: number;
	items: {
		id: number;
		type: 'audio2';
		title: string | null;
		episode: {
			id: number;
			title: string;
			aired_on: string | null;
			url: string;
			duration: string | null;
			category: { id: number; title: string };
		};
		caller: number | null;
		caller_label: string | null;
		timestamp: number;
		timestamp_formatted: string;
		/** HTML-escaped, matches wrapped in <mark>. */
		snippet: string;
	}[];
	facets: {
		categories: { id: number; title: string; count: number }[];
		years: { year: number | null; count: number }[];
	};
}

export interface SearchRequestBody {
	keyword: string;
	page: number;
	paginate: number;
	selectedCategory: string[];
	selected_nodes?: { audio?: { category_ids?: number[]; audio_ids?: number[] } };
}
