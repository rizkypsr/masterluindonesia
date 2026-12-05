<script lang="ts">
	import { tick } from 'svelte';
	import { searchAudio } from '#lib/api/search.js';
	import type { Audio2Episode } from '#lib/types/audio2.js';
	import type { SearchItem } from '#lib/types/search.js';
	import { audio2FormatDate, audio2ShortDuration } from '#lib/utils/audio2.js';
	import EpisodeView from './EpisodeView.svelte';
	import SearchResults from './SearchResults.svelte';
	import IconMusic from '~icons/mdi/music-note';
	import IconSearch from '~icons/mdi/magnify';
	import IconClose from '~icons/mdi/close';

	type ListEpisode = Audio2Episode & { category?: { id: number; title: string } };

	/** Timeline mixes categories: `showCategory` shows each row's category. */
	let { episodes, showCategory = false }: { episodes: ListEpisode[]; showCategory?: boolean } = $props();

	const rowMeta = (ep: ListEpisode) =>
		[
			showCategory ? ep.category?.title : '',
			audio2FormatDate(ep.aired_on),
			// No-transcript rows are told apart by their gray thumbnail.
			ep.segment_count > 0 ? `${ep.segment_count} segmen` : ''
		]
			.filter(Boolean)
			.join(' · ');

	// One episode open at a time (single audio).
	let openId = $state<number | null>(null);
	async function openEpisode(id: number) {
		openId = id;
		await tick();
		document.getElementById(`ep-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	// ---------------- Search inside one audio ----------------
	interface EpSearch {
		query: string;
		keyword: string;
		results: SearchItem[];
		loading: boolean;
		failed: boolean;
		req: number;
	}
	let searches = $state<Record<number, EpSearch>>({});
	const inputs: Record<number, HTMLInputElement | undefined> = {};

	async function openSearch(id: number) {
		searches[id] = { query: '', keyword: '', results: [], loading: false, failed: false, req: 0 };
		await tick();
		inputs[id]?.focus();
	}

	function closeSearch(id: number) {
		delete searches[id];
	}

	async function runSearch(id: number) {
		const s = searches[id];
		const keyword = s?.query.trim();
		if (!s || !keyword) return;
		const req = ++s.req;
		s.keyword = keyword;
		s.loading = true;
		s.failed = false;
		s.results = [];
		try {
			const found = await searchAudio(keyword, { episode: id });
			if (req === s.req) s.results = found;
		} catch (e) {
			console.error('Audio 2 episode search failed', e);
			if (req === s.req) s.failed = true;
		} finally {
			if (req === s.req) s.loading = false;
		}
	}
</script>

<div class="space-y-2">
	{#each episodes as ep (ep.id)}
		<div id="ep-{ep.id}" class="scroll-mt-4">
			<!-- Row / opened card. Hidden (not destroyed) while searching so the open episode keeps playing. -->
			<div class="relative {openId === ep.id ? 'mt-4 mb-3' : 'flex items-center gap-2'}" class:hidden={!!searches[ep.id]}>
				{#if openId !== ep.id}
					<!-- A real link so crawlers find the episode page; a plain click expands it inline. -->
					<a
						href="/audio2/{ep.id}"
						onclick={(e) => {
							if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
							e.preventDefault();
							openEpisode(ep.id);
						}}
						class="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
					>
						<div
							class="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg {ep.segment_count > 0
								? 'bg-gradient-to-b from-[#c9a227] to-[#8b7355]'
								: 'bg-gray-300 dark:bg-gray-700'}"
						>
							<IconMusic class="h-7 w-7 text-white" />
						</div>
						<div class="min-w-0 flex-1 text-left">
							<p class="line-clamp-2 text-lg font-medium break-words text-black dark:text-white">{ep.title}</p>
							<div class="flex items-baseline gap-2 text-sm text-gray-500 dark:text-gray-400">
								<p class="min-w-0 flex-1 truncate">{rowMeta(ep)}</p>
								<span class="shrink-0 tabular-nums">{audio2ShortDuration(ep.duration)}</span>
							</div>
						</div>
					</a>
					<button type="button" aria-label="Cari dalam audio ini" class="rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700" onclick={() => openSearch(ep.id)}>
						<IconSearch class="h-6 w-6 text-black dark:text-white" />
					</button>
				{:else}
					<EpisodeView episodeId={ep.id} categoryTitle={showCategory ? (ep.category?.title ?? '') : ''} inline autoplay oncollapse={() => (openId = null)} />
					<button
						type="button"
						aria-label="Cari dalam audio ini"
						onclick={() => openSearch(ep.id)}
						class="absolute -top-3 left-1/2 z-10 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border-2 border-gold bg-white shadow-lg transition-colors hover:bg-gray-50 dark:border-yellow-600 dark:bg-gray-800 dark:hover:bg-gray-700"
					>
						<IconSearch class="h-4 w-4 text-black dark:text-white" />
					</button>
				{/if}
			</div>

			{#if searches[ep.id]}
				{@const s = searches[ep.id]}
				<div class="mb-2 flex items-center gap-3">
					<input
						bind:this={inputs[ep.id]}
						bind:value={s.query}
						type="search"
						placeholder="Cari dalam audio ini..."
						enterkeyhint="search"
						class="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-white"
						onkeyup={(e) => e.key === 'Enter' && runSearch(ep.id)}
					/>
					{#if s.query.trim()}
						<button type="button" onclick={() => runSearch(ep.id)} class="rounded bg-primary px-3 py-2 text-sm font-medium text-black hover:bg-primary/90">Cari</button>
					{/if}
					<button type="button" aria-label="Tutup pencarian" class="p-1" onclick={() => closeSearch(ep.id)}>
						<IconClose class="h-6 w-6 text-black dark:text-white" />
					</button>
				</div>
				{#if s.keyword || s.loading}
					<div class="mb-4"><SearchResults items={s.results} keyword={s.keyword} loading={s.loading} failed={s.failed} onretry={() => runSearch(ep.id)} /></div>
				{/if}
			{/if}
		</div>
	{/each}

	<!-- Room for the bottom player so the last row is not hidden under it -->
	{#if openId !== null}<div class="h-56" aria-hidden="true"></div>{/if}
</div>
