<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { fetchCategories, fetchCategoryMonth, fetchTimelineMonth } from '#lib/api/audio2.js';
	import { searchAudio } from '#lib/api/search.js';
	import ShowAllToggle from '#lib/components/ShowAllToggle.svelte';
	import EpisodeList from '#lib/components/audio2/EpisodeList.svelte';
	import SearchResults from '#lib/components/audio2/SearchResults.svelte';
	import { audio2List as s, loadAudio2Prefs, setAudio2Pref, type Audio2View } from '#lib/stores/audio2.svelte.js';
	import { shareLink } from '#lib/stores/ui.svelte.js';
	import type { Audio2Category, Audio2MonthPage, Audio2TimelineEpisode } from '#lib/types/audio2.js';
	import type { SearchItem } from '#lib/types/search.js';
	import {
		audio2MonthLabel,
		audio2YearLabel,
		audio2ErrorHint,
		periodLabel
	} from '#lib/utils/audio2.js';
	import IconShare from '~icons/mdi/share-variant';
	import TopicInfo from '#lib/components/topics/TopicInfo.svelte';
	import IconClose from '~icons/mdi/close';
	import IconTune from '~icons/mdi/tune-variant';
	import IconAlert from '~icons/mdi/alert-circle-outline';
	import IconChevronUp from '~icons/mdi/chevron-up';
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

	// ---------------- Folding filters ----------------
	// Open: the full filter panel. Folded: gone, summed up under the "Audio" title; the tune button opens
	// it again. Scrolling the list down folds it; "Perkecil" folds it and is remembered.
	let filtersEl = $state<HTMLElement | null>(null);
	let lastScrollTop = 0;

	function onListScroll(e: Event) {
		const top = Math.max(0, (e.currentTarget as HTMLElement).scrollTop);
		const down = top > lastScrollTop;
		lastScrollTop = top;
		// Keep them while typing in the search box (the keyboard scrolls the list).
		const typing = filtersEl?.contains(document.activeElement) ?? false;
		if (down && top > 24 && !s.filtersCollapsed && !typing) s.filtersCollapsed = true;
	}

	function collapseFilters() {
		s.filtersCollapsed = true;
		setAudio2Pref('filtersCollapsed', true);
	}

	async function openFilters() {
		s.filtersCollapsed = false;
		setAudio2Pref('filtersCollapsed', false);
		await tick();
		revealSelectedChips();
	}

	const filterSummary = $derived.by(() => {
		const [year, month] = s.view === 'timeline' ? [s.tlYear, s.tlMonth] : [s.year, s.month];
		return [
			s.view === 'timeline' ? 'Timeline' : selectedCategory?.title,
			year === undefined ? '' : audio2YearLabel(year),
			month === undefined ? '' : audio2MonthLabel(month)
		]
			.filter(Boolean)
			.join(' · ');
	});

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
	let categoriesHint = $state('');
	let catPage = $state<Audio2MonthPage | null>(null);
	let episodesPending = $state(false);
	let episodesFailed = $state(false);
	let episodesHint = $state('');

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
			categoriesHint = audio2ErrorHint(e);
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
			if (req === episodesRequest) {
				episodesFailed = true;
				episodesHint = audio2ErrorHint(e);
			}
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
	let timelineHint = $state('');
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
			// A failed silent refresh keeps the list as is.
			if (req === timelineRequest && !silent) {
				timelineFailed = true;
				timelineHint = audio2ErrorHint(e);
			}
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
		loadAudio2Prefs(); // saved "Perkecil" choice (after hydration: the prerendered page has the filters open)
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
	let searchHint = $state('');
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
			if (req === searchRequest) {
				searchFailed = true;
				searchHint = audio2ErrorHint(e);
			}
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

	const chip = (on: boolean) =>
		`flex h-11 shrink-0 items-center rounded-full px-4 text-[15px] transition-colors ${
			on ? 'bg-primary font-medium text-black dark:bg-yellow-500' : 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
		}`;
	const label = 'px-4 pt-3 pb-1.5 text-[13px] text-gray-500 dark:text-gray-400';
	const chipRow = 'scrollbar-hide flex gap-2 overflow-x-auto px-4';
	const headBtn = 'relative flex h-11 w-11 items-center justify-center rounded-xl text-black hover:bg-gray-100 dark:text-white dark:hover:bg-gray-700';
</script>

<Seo title="Audio Master Lu dengan transkrip" description="Dengarkan audio Tanya Jawab, Shuohua, dan Totem Master Lu Jun Hong (Xin Ling Fa Men / XLFM) per tahun atau per kategori, lengkap dengan transkrip bahasa Indonesia per penelepon." path="/audio" />

{#snippet searchBox()}
	{#if canSearch}
		<div class="flex items-center gap-2 px-4 pt-3">
			<input
				bind:value={searchQuery}
				type="text"
				enterkeyhint="search"
				placeholder={searchPlaceholder}
				aria-label={searchPlaceholder}
				class="h-11 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-white"
				onkeyup={(e) => e.key === 'Enter' && runSearch()}
			/>
			{#if searchQuery.trim()}
				<button onclick={runSearch} class="h-11 rounded-xl bg-primary px-4 font-medium text-black hover:bg-primary/90 dark:bg-yellow-500">Cari</button>
			{/if}
			{#if hasSearched}
				<button aria-label="Tutup pencarian" onclick={clearSearch} class="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700">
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

{#snippet errorState(text: string, hint: string, retry: () => void)}
	<div class="px-6 py-10 text-center" role="alert">
		<IconAlert class="mx-auto mb-2 h-10 w-10 text-gray-400 dark:text-gray-500" aria-hidden="true" />
		<p class="text-lg font-medium text-black dark:text-white">{text}</p>
		{#if hint}<p class="mx-auto mt-1 max-w-xs text-sm text-gray-500 dark:text-gray-400">{hint}</p>{/if}
		<button onclick={retry} class="mt-4 min-h-11 rounded-full bg-primary px-5 py-2 font-medium text-black">Coba lagi</button>
	</div>
{/snippet}

{#snippet skeleton(n: number)}
	<div class="space-y-3 px-4 pt-3">
		{#each { length: n } as _, i (i)}
			<div class="h-14 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-700"></div>
		{/each}
	</div>
{/snippet}

{#snippet yearMonthChips(years: { year: number | null }[], year: number | null | undefined, onyear: (y: number | null) => void, months: { month: number | null }[], month: number | null | undefined, onmonth: (m: number | null) => void)}
	{#if years.length > 0}
		<p class={label}>Tahun</p>
		<div data-chips class={chipRow}>
			{#each years as y (String(y.year))}
				<button onclick={() => onyear(y.year)} aria-pressed={year === y.year} class={chip(year === y.year)}>{audio2YearLabel(y.year)}</button>
			{/each}
		</div>
	{/if}
	{#if months.length > 1 || (months[0] && months[0].month != null)}
		<p class={label}>Bulan</p>
		<div data-chips class={chipRow}>
			{#each months as m (String(m.month))}
				<button onclick={() => onmonth(m.month)} aria-pressed={month === m.month} class={chip(month === m.month)}>{audio2MonthLabel(m.month)}</button>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet listHead(period: string, count: number)}
	<div class="flex items-baseline justify-between px-4 pt-4 pb-1.5 text-sm text-gray-500 dark:text-gray-400">
		<span class="text-[15px] font-medium text-black dark:text-white">{period}</span>
		<span>{count} episode{s.showAll ? '' : ' dengan transkrip'}</span>
	</div>
{/snippet}

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<header class="relative z-20 flex min-h-14 shrink-0 items-center gap-1 bg-white py-1.5 pr-2 pl-4 shadow-sm dark:bg-gray-800">
		<div class="min-w-0 flex-1 leading-tight">
			<h1 class="text-xl font-semibold text-black dark:text-white">Audio</h1>
			{#if s.filtersCollapsed && filterSummary}
				<p class="truncate text-[13px] text-gray-500 dark:text-gray-400">{filterSummary}</p>
			{/if}
		</div>
		{#if s.filtersCollapsed}
			<button aria-label="Buka filter" aria-expanded="false" aria-controls="audio-filters" onclick={openFilters} class={headBtn}>
				<IconTune class="h-6 w-6" />
				<span class="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary dark:bg-yellow-400" aria-hidden="true"></span>
			</button>
		{/if}
		<TopicInfo type="audio" title="Informasi Audio" />
		<button aria-label="Bagikan" onclick={shareView} class={headBtn}>
			<IconShare class="h-6 w-6" />
		</button>
	</header>

	<!-- Filters: open, or folded into the summary under the title -->
	<div class="grid shrink-0 transition-[grid-template-rows] duration-200 ease-out {s.filtersCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}">
		<div id="audio-filters" bind:this={filtersEl} class="min-h-0 overflow-hidden" inert={s.filtersCollapsed}>
			<div class="pt-3">
				<div class="mx-4 flex items-center gap-2">
					<div class="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-gray-200 p-[3px] dark:bg-gray-800">
						{#each views as v (v.value)}
							<button
								onclick={() => setView(v.value)}
								aria-pressed={s.view === v.value}
								class="h-11 rounded-[9px] text-[15px] transition-colors {s.view === v.value
									? 'bg-white font-medium text-black shadow-sm dark:bg-gray-100'
									: 'text-gray-700 dark:text-gray-300'}"
							>
								{v.label}
							</button>
						{/each}
					</div>
					<ShowAllToggle bind:value={s.showAll} />
				</div>

				{#if s.view === 'category'}
					<!-- Nothing to pick when the categories failed: the error below says so. -->
					{#if !categoriesFailed}<p class={label}>Kategori</p>{/if}
					{#if categoriesPending && categories.length === 0}
						<div class="flex gap-2 px-4">
							{#each { length: 4 } as _, i (i)}
								<div class="h-11 w-24 shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700"></div>
							{/each}
						</div>
					{:else}
						<div data-chips class={chipRow}>
							{#each categories as cat (cat.id)}
								<button onclick={() => selectCategory(cat.id)} aria-pressed={s.categoryId === cat.id} class={chip(s.categoryId === cat.id)}>{cat.title}</button>
							{/each}
						</div>
					{/if}
					{@render searchBox()}
					{#if !hasSearched}
						{@render yearMonthChips(yearGroups, s.year, selectYear, monthGroups, s.month, selectMonth)}
					{/if}
				{:else}
					{@render searchBox()}
					{#if !hasSearched}
						{@render yearMonthChips(timelineYears, s.tlYear, selectTimelineYear, timelineMonths, s.tlMonth, selectTimelineMonth)}
					{/if}
				{/if}

				<button
					onclick={collapseFilters}
					aria-controls="audio-filters"
					aria-expanded="true"
					aria-label="Perkecil filter"
					title="Perkecil filter"
					class="mt-2.5 flex h-11 w-full items-center justify-center border-b border-gray-200 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400"
				>
					<IconChevronUp class="h-6 w-6" />
				</button>
			</div>
		</div>
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto pb-6" onscroll={onListScroll}>
		{#if hasSearched}
			<div class="px-4 pt-3">
				<p class="mb-4 text-sm tracking-wide text-gray-500 uppercase dark:text-gray-400">HASIL PENCARIAN "{searchedKeyword}"</p>
				<SearchResults items={searchResults} keyword={searchedKeyword} loading={isSearching} failed={searchFailed} hint={searchHint} onretry={runSearch} />
			</div>
		{:else if s.view === 'category'}
			{#if categoriesFailed}
				{@render errorState('Gagal memuat kategori', categoriesHint, retryCategories)}
			{:else if episodesPending}
				{@render skeleton(4)}
			{:else if episodesFailed}
				{@render errorState('Gagal memuat daftar audio', episodesHint, () => loadEpisodes())}
			{:else if yearGroups.length > 0}
				{@render listHead(periodLabel(s.month, s.year), visibleEpisodes.length)}
				<EpisodeList episodes={visibleEpisodes} categoryTitle={selectedCategory?.title ?? ''} />
			{:else if s.categoryId}
				{@render emptyState(s.showAll ? 'Belum ada audio di kategori ini' : 'Belum ada audio dengan transkrip di kategori ini')}
			{/if}
		{:else if timelinePending}
			{@render skeleton(5)}
		{:else if timelineFailed}
			{@render errorState('Gagal memuat daftar audio', timelineHint, () => loadTimeline())}
		{:else if timelineMonths.length > 0}
			{@render listHead(periodLabel(s.tlMonth, s.tlYear), timelineEpisodes.length)}
			<EpisodeList episodes={timelineEpisodes} />
		{:else}
			{@render emptyState(s.showAll ? 'Belum ada audio' : 'Belum ada audio dengan transkrip')}
		{/if}
	</div>
</div>
