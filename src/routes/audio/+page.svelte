<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { fetchCategories, fetchCategoryMonth, fetchTimelineMonth } from '#lib/api/audio2.js';
	import { searchAudio } from '#lib/api/search.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ShowAllToggle from '#lib/components/ShowAllToggle.svelte';
	import EpisodeList from '#lib/components/audio2/EpisodeList.svelte';
	import SearchResults from '#lib/components/audio2/SearchResults.svelte';
	import { audio2List as s, type Audio2View } from '#lib/stores/audio2.svelte.js';
	import { shareLink } from '#lib/stores/ui.svelte.js';
	import type { Audio2Category, Audio2MonthPage, Audio2TimelineEpisode } from '#lib/types/audio2.js';
	import type { SearchItem } from '#lib/types/search.js';
	import {
		audio2MonthLabel,
		audio2YearLabel,
		periodLabel
	} from '#lib/utils/audio2.js';
	import IconShare from '~icons/mdi/share-variant';
	import IconClose from '~icons/mdi/close';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const views: { value: Audio2View; label: string }[] = [
		{ value: 'timeline', label: 'Per timeline' },
		{ value: 'category', label: 'Per kategori' }
	];

	// ---------------- Deep link: /audio?view=timeline&category=2&all=1&year=2012&month=3 ----------------
	// Browser only: the prerendered page has no query string.
	if (browser) {
		const q = page.url.searchParams;
		const v = q.get('view');
		if (v === 'timeline' || v === 'category') s.view = v;
		if (q.get('all') === '1') s.showAll = true;
		if (q.get('category')) s.categoryId = Number(q.get('category')) || null;
		// Year/month: a number, or "none" for the "Tanpa tahun" group.
		const periodParam = (v: string | null) => (v === 'none' ? null : Number(v) || undefined);
		if (q.has('year')) {
			const year = periodParam(q.get('year'));
			const month = q.has('month') ? periodParam(q.get('month')) : undefined;
			if (s.view === 'timeline') [s.tlYear, s.tlMonth] = [year, month];
			else [s.year, s.month] = [year, month];
		}
	}

	// ---------------- Collapsing filters (floating SliverAppBar) ----------------
	let filtersEl = $state<HTMLElement | null>(null);
	// Start at the default view's height (measured, 412 px wide) so the prerendered list does not shift
	// down once the real height is measured (CLS).
	let filtersHeight = $state(128);
	// How far the filters are slid up (0 = shown, filtersHeight = gone). Follows the scroll, never more
	// than the scroll position (so no gap opens above the list), and snaps when scrolling stops.
	let filtersOffset = $state(0);
	let filtersSnapping = $state(false);
	let lastScrollTop = 0;
	let snapTimer: ReturnType<typeof setTimeout> | undefined;

	function onListScroll(e: Event) {
		const el = e.currentTarget as HTMLElement;
		const top = Math.max(0, el.scrollTop);
		const delta = top - lastScrollTop;
		lastScrollTop = top;
		const h = filtersHeight;
		// Keep them while typing in a search box (the keyboard scrolls the list).
		const typing = filtersEl?.contains(document.activeElement) ?? false;
		filtersSnapping = false;
		filtersOffset = typing ? 0 : Math.min(top, h, Math.max(0, filtersOffset + delta));
		clearTimeout(snapTimer);
		snapTimer = setTimeout(() => {
			const off = filtersOffset;
			if (off <= 0 || off >= h) return;
			filtersSnapping = true;
			// Hide fully only when the list is scrolled past them; else show them again.
			if (off > h / 2 && top >= h) filtersOffset = h;
			else if (top < h) el.scrollTo({ top: off > h / 2 ? h : 0, behavior: 'smooth' });
			else filtersOffset = 0;
		}, 140);
	}

	/** Bring the selected chip of each horizontal chip row into view (e.g. 2012 / Maret from a link). */
	function revealSelectedChips() {
		filtersEl?.querySelectorAll<HTMLElement>('[data-chips]').forEach((row) => {
			const chip = row.querySelector<HTMLElement>('[aria-pressed="true"]');
			if (!chip) return;
			const left = chip.offsetLeft - row.offsetLeft;
			if (left < row.scrollLeft || left + chip.offsetWidth > row.scrollLeft + row.clientWidth) {
				row.scrollTo({ left: left - (row.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' });
			}
		});
	}

	// ---------------- Per kategori ----------------
	// Both views hold one "month page": the year → month index plus the picked month's episodes
	// (#lib/api/audio2.js fetchCategoryMonth / fetchTimelineMonth). Picking a year or month loads it.
	let categories = $state<Audio2Category[]>([]);
	let categoriesPending = $state(false);
	let categoriesFailed = $state(false);
	let catPage = $state<Audio2MonthPage | null>(null);
	let episodesPending = $state(false);
	let episodesFailed = $state(false);

	const selectedCategory = $derived(categories.find((c) => c.id === s.categoryId) ?? null);
	const yearGroups = $derived(catPage?.years ?? []);
	const monthGroups = $derived(yearGroups.find((y) => y.year === s.year)?.months ?? []);
	const visibleEpisodes = $derived(catPage?.episodes ?? []);

	function applyCategories(list: Audio2Category[]) {
		categories = list;
		// Keep the remembered category if it still exists; else the first with transcripts, then the first.
		if (!list.some((c) => c.id === s.categoryId)) {
			const firstWithText = list.find((c) => c.episode_with_transcript_count > 0);
			s.categoryId = (firstWithText ?? list[0])?.id ?? null;
		}
	}

	async function loadCategories() {
		categoriesPending = categories.length === 0;
		categoriesFailed = false;
		try {
			applyCategories(await fetchCategories());
		} catch (e) {
			console.error('Failed to load Audio 2 categories', e);
			categoriesFailed = categories.length === 0;
		} finally {
			categoriesPending = false;
		}
	}

	async function retryCategories() {
		await loadCategories();
		if (!categoriesFailed) loadEpisodes();
	}

	let episodesRequest = 0;
	let episodesShowAll: boolean | null = null; // showAll the loaded page was fetched with
	/** Loads s.year / s.month (the API falls back when they are gone) and syncs them from the answer. */
	async function loadEpisodes(fresh = false) {
		if (!s.categoryId) {
			catPage = null;
			return;
		}
		const req = ++episodesRequest;
		episodesShowAll = s.showAll;
		episodesPending = true;
		episodesFailed = false;
		try {
			const data = await fetchCategoryMonth(s.categoryId, s.showAll, { year: s.year, month: s.month, fresh });
			if (req !== episodesRequest) return;
			catPage = data;
			s.year = data.years.length > 0 ? data.year : undefined;
			s.month = data.years.length > 0 ? data.month : undefined;
		} catch (e) {
			// Keep the year / month chips of the page on screen, so another one can be picked.
			if (req === episodesRequest) episodesFailed = true;
			console.error('Failed to load Audio 2 episodes', e);
		} finally {
			if (req === episodesRequest) episodesPending = false;
		}
	}

	function selectCategory(id: number) {
		if (s.categoryId === id) return;
		s.categoryId = id;
		s.year = undefined;
		s.month = undefined;
		catPage = null;
		clearSearch();
		loadEpisodes();
	}

	function selectYear(year: number | null) {
		if (s.year === year) return;
		s.year = year;
		s.month = undefined; // first month of that year
		loadEpisodes();
	}

	function selectMonth(month: number | null) {
		if (s.month === month) return;
		s.month = month;
		loadEpisodes();
	}

	// ---------------- Per timeline ----------------
	let tlPage = $state<Audio2MonthPage<Audio2TimelineEpisode> | null>(null);
	let timelinePending = $state(false);
	let timelineFailed = $state(false);
	const timelineYears = $derived(tlPage?.years ?? []);
	const timelineMonths = $derived(timelineYears.find((y) => y.year === s.tlYear)?.months ?? []);
	const timelineEpisodes = $derived(tlPage?.episodes ?? []);

	let timelineRequest = 0;
	let timelineShowAll: boolean | null = null;

	function applyTimeline(data: Audio2MonthPage<Audio2TimelineEpisode>) {
		tlPage = data;
		s.tlYear = data.years.length > 0 ? data.year : undefined;
		s.tlMonth = data.years.length > 0 ? data.month : undefined;
	}

	/** `silent`: refresh what is on screen without the skeleton (after the prerendered first paint). */
	async function loadTimeline(silent = false) {
		const req = ++timelineRequest;
		timelineShowAll = s.showAll;
		timelinePending = !silent;
		if (!silent) timelineFailed = false;
		try {
			const data = await fetchTimelineMonth(s.showAll, { year: s.tlYear, month: s.tlMonth, fresh: silent });
			if (req !== timelineRequest) return;
			applyTimeline(data);
		} catch (e) {
			if (req === timelineRequest && !silent) timelineFailed = true; // a failed silent refresh keeps the list as is
			console.error('Failed to load Audio 2 timeline', e);
		} finally {
			if (req === timelineRequest) timelinePending = false;
		}
	}

	function selectTimelineYear(year: number | null) {
		if (s.tlYear === year) return;
		clearSearch();
		s.tlYear = year;
		s.tlMonth = undefined;
		loadTimeline();
	}

	function selectTimelineMonth(month: number | null) {
		if (s.tlMonth === month) return;
		s.tlMonth = month;
		loadTimeline();
	}

	// ---------------- Shared ----------------
	function setView(v: Audio2View) {
		if (s.view === v) return;
		s.view = v;
		filtersOffset = 0;
		clearSearch();
		// Reload a view when it was never loaded or the eye toggle changed meanwhile.
		if (v === 'category') {
			if (!catPage || episodesShowAll !== s.showAll) loadEpisodes();
		} else if (!tlPage || timelineShowAll !== s.showAll) {
			loadTimeline();
		}
	}

	// Eye toggle → reload the current view.
	let showAllSeen = s.showAll;
	$effect(() => {
		const all = s.showAll;
		if (all === showAllSeen) return;
		showAllSeen = all;
		untrack(() => (s.view === 'category' ? loadEpisodes() : loadTimeline()));
	});

	$effect(() => {
		// Re-run whenever a selection or a list changes.
		void [s.view, s.categoryId, s.year, s.month, s.tlYear, s.tlMonth, catPage, tlPage, categoriesPending];
		tick().then(revealSelectedChips);
	});

	// Prerendered / preloaded data (default view only): render it right away, then refresh on mount.
	// Read once: a later navigation back to /audio remounts the page.
	const initial = untrack(() => data);
	const preloaded = initial.timeline !== null && s.view === 'timeline' && !s.showAll && s.tlYear === undefined;
	if (initial.categories) applyCategories(initial.categories);
	if (preloaded && initial.timeline) {
		timelineShowAll = false;
		applyTimeline(initial.timeline);
	}

	onMount(async () => {
		await loadCategories();
		if (s.view === 'category') loadEpisodes();
		else loadTimeline(preloaded);
	});

	// ---------------- Search inside the category / the timeline year ----------------
	let searchQuery = $state('');
	let searchedKeyword = $state('');
	let hasSearched = $state(false);
	let isSearching = $state(false);
	let searchFailed = $state(false);
	let searchResults = $state<SearchItem[]>([]);
	let searchRequest = 0;

	const searchPlaceholder = $derived(s.view === 'timeline' ? 'Cari dalam tahun ini...' : 'Cari dalam kategori ini...');
	const canSearch = $derived(s.view === 'category' ? !!s.categoryId : !!tlPage);

	async function runSearch() {
		const keyword = searchQuery.trim();
		if (!keyword || !canSearch) return;
		const scope =
			s.view === 'category'
				? { category: s.categoryId! }
				: { year: tlPage?.year ?? null, yearEpisodeIds: tlPage?.yearEpisodeIds ?? tlPage?.episodes.map((e) => e.id) ?? [] };
		searchedKeyword = keyword;
		hasSearched = true;
		searchResults = [];
		isSearching = true;
		searchFailed = false;
		const req = ++searchRequest;
		try {
			const found = await searchAudio(keyword, scope);
			if (req === searchRequest) searchResults = found;
		} catch (e) {
			console.error('Audio 2 scoped search failed', e);
			if (req === searchRequest) searchFailed = true;
		} finally {
			if (req === searchRequest) isSearching = false;
		}
	}

	function clearSearch() {
		searchRequest++;
		isSearching = false;
		searchFailed = false;
		searchQuery = '';
		searchedKeyword = '';
		hasSearched = false;
		searchResults = [];
	}

	function shareView() {
		const params = new URLSearchParams({ view: s.view });
		if (s.view === 'category' && s.categoryId) params.set('category', String(s.categoryId));
		if (s.showAll) params.set('all', '1');
		const [year, month] = s.view === 'timeline' ? [s.tlYear, s.tlMonth] : [s.year, s.month];
		if (year !== undefined) params.set('year', year === null ? 'none' : String(year));
		if (month !== undefined) params.set('month', month === null ? 'none' : String(month));
		shareLink('Audio', `${location.origin}/audio?${params}`);
	}

	const chipBig = (on: boolean) =>
		`shrink-0 rounded-full px-4 py-2 text-lg font-medium transition-colors ${
			on ? 'bg-primary text-black dark:bg-yellow-500' : 'bg-primary/40 text-black dark:bg-gray-700 dark:text-gray-300'
		}`;
	const chipSmall = (on: boolean) =>
		`shrink-0 rounded-full px-4 py-1.5 text-lg font-medium transition-colors ${
			on
				? 'bg-primary text-black dark:bg-yellow-500'
				: 'border border-gray-300 bg-white text-black dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300'
		}`;
</script>

<Seo title="Audio Master Lu dengan transkrip" description="Dengarkan audio Tanya Jawab, Shuohua, dan Totem Master Lu per tahun atau per kategori, lengkap dengan transkrip bahasa Indonesia per penelepon." path="/audio" />

{#snippet searchBox()}
	{#if canSearch}
		<div class="flex items-center gap-3 pb-3">
			<input
				bind:value={searchQuery}
				type="text"
				enterkeyhint="search"
				placeholder={searchPlaceholder}
				class="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 text-lg text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-white"
				onkeyup={(e) => e.key === 'Enter' && runSearch()}
			/>
			{#if searchQuery.trim()}
				<button onclick={runSearch} class="rounded bg-primary px-3 py-2 font-medium text-black hover:bg-primary/90">Cari</button>
			{/if}
			{#if hasSearched}
				<button aria-label="Tutup pencarian" onclick={clearSearch} class="rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700">
					<IconClose class="h-6 w-6 text-black dark:text-white" />
				</button>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet emptyState(text: string)}
	<div class="px-4 py-10 text-center">
		<p class="text-lg text-gray-500 dark:text-gray-400">{text}</p>
		{#if !s.showAll}
			<button onclick={() => (s.showAll = true)} class="mt-3 rounded-full bg-primary px-4 py-2 font-medium text-black">
				Tampilkan semua audio
			</button>
		{/if}
	</div>
{/snippet}

{#snippet errorState(text: string, retry: () => void)}
	<div class="px-4 py-10 text-center">
		<p class="text-lg text-gray-500 dark:text-gray-400">{text}</p>
		<button onclick={retry} class="mt-3 rounded-full bg-primary px-4 py-2 font-medium text-black">Coba lagi</button>
	</div>
{/snippet}

{#snippet skeleton(n: number)}
	<div class="space-y-3">
		{#each { length: n } as _, i (i)}
			<div class="h-16 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-700"></div>
		{/each}
	</div>
{/snippet}

<div class="flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
	<PageHeader title="Audio">
		{#snippet actions()}
			<button aria-label="Bagikan" onclick={shareView} class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
		{/snippet}
	</PageHeader>

	<div class="relative min-h-0 flex-1 overflow-hidden">
		<!-- Filters float over the list: they slide away while scrolling down and come back on any scroll up. -->
		<div
			bind:this={filtersEl}
			bind:offsetHeight={filtersHeight}
			class="absolute inset-x-0 top-0 z-10 bg-gray-50 px-4 pt-3 pb-1 dark:bg-gray-900
				{filtersSnapping ? 'transition-transform duration-200 ease-out' : ''}
				{filtersOffset >= filtersHeight ? '' : 'shadow-[0_6px_6px_-6px_rgba(0,0,0,0.12)]'}"
			style:transform="translateY(-{filtersOffset}px)"
		>
			<div class="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-gray-200 p-1 dark:bg-gray-800">
				{#each views as v (v.value)}
					<button
						onclick={() => setView(v.value)}
						aria-pressed={s.view === v.value}
						class="h-10 rounded-lg text-lg font-medium transition-colors {s.view === v.value
							? 'bg-primary text-black dark:bg-yellow-500'
							: 'text-black dark:text-gray-200'}"
					>
						{v.label}
					</button>
				{/each}
			</div>

			{#if s.view === 'category'}
				<!-- Per kategori: category chips + show-all toggle, then year / month -->
				{#if categoriesPending && categories.length === 0}
					<div class="flex gap-2 pb-3">
						{#each { length: 4 } as _, i (i)}
							<div class="h-10 w-24 shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700"></div>
						{/each}
					</div>
				{:else}
					<div class="flex items-center gap-2 pb-3">
						<div data-chips class="scrollbar-hide flex min-w-0 flex-1 gap-2 overflow-x-auto">
							{#each categories as cat (cat.id)}
								<button onclick={() => selectCategory(cat.id)} aria-pressed={s.categoryId === cat.id} class={chipBig(s.categoryId === cat.id)}>
									{cat.title}
								</button>
							{/each}
						</div>
						<ShowAllToggle bind:value={s.showAll} />
					</div>
				{/if}

				{@render searchBox()}

				{#if !hasSearched && yearGroups.length > 0}
					<div data-chips class="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
						{#each yearGroups as y (String(y.year))}
							<button onclick={() => selectYear(y.year)} aria-pressed={s.year === y.year} class={chipSmall(s.year === y.year)}>
								{audio2YearLabel(y.year)}
							</button>
						{/each}
					</div>
					{#if monthGroups.length > 1 || (monthGroups[0] && monthGroups[0].month != null)}
						<div data-chips class="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
							{#each monthGroups as m (String(m.month))}
								<button onclick={() => selectMonth(m.month)} aria-pressed={s.month === m.month} class={chipSmall(s.month === m.month)}>
									{audio2MonthLabel(m.month)}
								</button>
							{/each}
						</div>
					{/if}
				{/if}
			{:else}
				<!-- Per timeline: year chips + show-all toggle, then month -->
				<div class="flex items-center gap-2 pb-3">
					<div data-chips class="scrollbar-hide flex min-w-0 flex-1 gap-2 overflow-x-auto">
						{#each timelineYears as y (String(y.year))}
							<button onclick={() => selectTimelineYear(y.year)} aria-pressed={s.tlYear === y.year} class={chipBig(s.tlYear === y.year)}>
								{audio2YearLabel(y.year)}
							</button>
						{/each}
					</div>
					<ShowAllToggle bind:value={s.showAll} />
				</div>

				{@render searchBox()}

				{#if !hasSearched && (timelineMonths.length > 1 || (timelineMonths[0] && timelineMonths[0].month != null))}
					<div data-chips class="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
						{#each timelineMonths as m (String(m.month))}
							<button onclick={() => selectTimelineMonth(m.month)} aria-pressed={s.tlMonth === m.month} class={chipSmall(s.tlMonth === m.month)}>
								{audio2MonthLabel(m.month)}
							</button>
						{/each}
					</div>
				{/if}
			{/if}
		</div>

		<div class="isolate h-full overflow-y-auto px-4 pb-8" onscroll={onListScroll} style:padding-top="{filtersHeight + 16}px">
			{#if hasSearched}
				<p class="mb-4 text-sm tracking-wide text-gray-500 uppercase dark:text-gray-400">HASIL PENCARIAN "{searchedKeyword}"</p>
				<SearchResults items={searchResults} keyword={searchedKeyword} loading={isSearching} failed={searchFailed} onretry={runSearch} />
			{:else if s.view === 'category'}
				{#if categoriesFailed}
					{@render errorState('Gagal memuat kategori', retryCategories)}
				{:else if episodesPending}
					{@render skeleton(4)}
				{:else if episodesFailed}
					{@render errorState('Gagal memuat audio', () => loadEpisodes())}
				{:else if yearGroups.length > 0}
					<p class="mb-3 text-sm text-gray-500 dark:text-gray-400">
						{selectedCategory?.title} · {periodLabel(s.month, s.year)} · {visibleEpisodes.length} episode{s.showAll ? '' : ' dengan transkrip'}
					</p>
					{#key `cat-${s.categoryId}-${s.year}-${s.month}`}
						<EpisodeList episodes={visibleEpisodes} />
					{/key}
				{:else if s.categoryId}
					{@render emptyState(s.showAll ? 'Belum ada audio di kategori ini' : 'Belum ada audio dengan transkrip di kategori ini')}
				{/if}
			{:else if timelinePending}
				{@render skeleton(5)}
			{:else if timelineFailed}
				{@render errorState('Gagal memuat audio', () => loadTimeline())}
			{:else if timelineMonths.length > 0}
				<p class="mb-3 text-sm text-gray-500 dark:text-gray-400">
					{periodLabel(s.tlMonth, s.tlYear)} · semua kategori · {timelineEpisodes.length} episode{s.showAll ? '' : ' dengan transkrip'}
				</p>
				{#key `tl-${s.tlYear}-${s.tlMonth}`}
					<EpisodeList episodes={timelineEpisodes} showCategory />
				{/key}
			{:else}
				{@render emptyState(s.showAll ? 'Belum ada audio' : 'Belum ada audio dengan transkrip')}
			{/if}
		</div>
	</div>
</div>
