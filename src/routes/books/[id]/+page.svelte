<script lang="ts">
	// Port of the Nuxt pages/books/[id].vue: book header (bookmark, share, find in page), search in the
	// whole book or in one chapter (POST /search, scope "Buku"), table of contents, zoom FAB.
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { onDestroy, tick, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import FindInPage from '#lib/components/FindInPage.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import ChapterItem from '#lib/components/books/ChapterItem.svelte';
	import BookSearchResultCard from '#lib/components/books/BookSearchResultCard.svelte';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { bookmarks } from '#lib/stores/bookmark.svelte.js';
	import { saveBookHistory } from '#lib/api/history.js';
	import { bookSearchResultHref, chapterIds, fetchBookChapters, searchBooks, type Chapter } from '#lib/api/books.js';
	import { getScroll, saveScroll, shareOrCopy } from '#lib/utils/bookHtml.js';
	import { htmlToSpeech, speak, stopSpeech } from '#lib/utils/speech.js';
	import type { SearchItem } from '#lib/types/search.js';
	import IconBack from '~icons/mdi/arrow-left';
	import IconStar from '~icons/mdi/star';
	import IconStarOutline from '~icons/mdi/star-outline';
	import IconShare from '~icons/mdi/share-variant';
	import IconDots from '~icons/mdi/dots-vertical';
	import IconSearch from '~icons/mdi/magnify';
	import IconClose from '~icons/mdi/close';
	import IconLoading from '~icons/mdi/loading';
	import IconPackage from '~icons/mdi/package-variant';
	import IconCancel from '~icons/mdi/cancel';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const bookId = $derived(page.params.id ?? '');

	// From the load (prerendered, or fetched on navigation): the table of contents is in the first render.
	// svelte-ignore state_referenced_locally
	let chapters = $state<Chapter[] | null>(data.chapters);
	let loadFailed = $state(false);
	let loadId = 0;
	let fontSize = $state(18);
	let showMenu = $state(false);
	let showFind = $state(false);
	let fabOpen = $state(false);
	let container = $state<HTMLElement | null>(null);

	const book = $derived(chapters?.[0]?.book ?? null);
	const bookTitle = $derived(book?.title || 'Buku');
	const bookCover = $derived(book?.url || '/favicon.svg');
	const isBookmarked = $derived(bookmarks.isBookmarked(3, bookTitle));

	// Whole-book search
	let searchQuery = $state('');
	let searchedKeyword = $state('');
	let hasSearched = $state(false);
	let isSearching = $state(false);
	let searchFailed = $state(false);
	let searchId = 0;
	let results = $state<SearchItem[]>([]);
	let expanded = $state(new Set<string>());
	let speakingKey = $state<string | null>(null);

	// Per-chapter search (one open at a time)
	let chapterSearchId = $state<number | null>(null);
	let chapterQuery = $state('');
	let chapterSearched = $state('');
	let chapterLoading = $state(false);
	let chapterFailed = $state(false);
	let chapterSearchReq = 0;
	let chapterResults = $state<SearchItem[]>([]);
	let chapterExpanded = $state(new Set<string>());
	let chapterInput = $state<HTMLInputElement | null>(null);

	// The Nuxt page was keep-alive: back from a search result shows the same results, zoom and chapter search.
	export const snapshot = {
		capture: () => ({
			searchQuery,
			searchedKeyword,
			hasSearched,
			results: $state.snapshot(results),
			expanded: [...expanded],
			fontSize,
			chapterSearchId,
			chapterQuery,
			chapterSearched,
			chapterResults: $state.snapshot(chapterResults),
			chapterExpanded: [...chapterExpanded]
		}),
		restore: (v: {
			searchQuery: string;
			searchedKeyword: string;
			hasSearched: boolean;
			results: SearchItem[];
			expanded: string[];
			fontSize: number;
			chapterSearchId: number | null;
			chapterQuery: string;
			chapterSearched: string;
			chapterResults: SearchItem[];
			chapterExpanded: string[];
		}) => {
			({ searchQuery, searchedKeyword, hasSearched, results, fontSize, chapterSearchId, chapterQuery, chapterSearched, chapterResults } = v);
			expanded = new Set(v.expanded);
			chapterExpanded = new Set(v.chapterExpanded);
		}
	};

	const keyOf = (i: SearchItem) => `${i.type}-${i.header_id}-${i.id}-${i.timestamp || ''}`;

	async function load(id: string, isRetry = false) {
		const req = ++loadId;
		const preloaded = !isRetry && data.chapters && data.bookId === id ? data.chapters : null;
		if (!preloaded) chapters = null;
		loadFailed = false;
		if (!isRetry) {
			clearSearch();
			closeChapterSearch();
		}
		let list: Chapter[];
		try {
			list = preloaded ?? (await fetchBookChapters(id));
		} catch (e) {
			console.error('Failed to load chapters', e);
			if (req !== loadId) return;
			loadFailed = true;
			chapters = [];
			return;
		}
		if (req !== loadId) return;
		chapters = list;
		bookmarks.fetchByType(3);
		// Back / forward reuses the kept page in Nuxt (keep-alive), which did not save history again.
		// An unknown book (no chapters, so no title) is not saved.
		if (navType !== 'popstate' && book) saveBookHistory(bookTitle, Number(id));
		await tick();
		const target = page.url.searchParams.get('chapterId');
		if (target) {
			const el = document.getElementById(`chapter-${target}`);
			if (el && container) container.scrollTop = el.offsetTop - container.offsetTop - 16;
		} else if (container) {
			container.scrollTop = getScroll(`book-${id}`);
		}
	}

	$effect(() => {
		const id = bookId;
		untrack(() => load(id));
	});

	let navType = '';
	afterNavigate(({ type }) => (navType = type));
	beforeNavigate(() => saveScroll(`book-${bookId}`, container));
	onDestroy(stopSpeech);

	const goBack = () => appBack('/books');

	async function handleSearch() {
		const q = searchQuery.trim();
		if (!q) return;
		searchedKeyword = q;
		hasSearched = true;
		isSearching = true;
		searchFailed = false;
		results = [];
		const req = ++searchId;
		try {
			const found = await searchBooks(q, chapterIds(chapters ?? []));
			if (req === searchId) results = found;
		} catch (e) {
			console.error('Search failed:', e);
			if (req === searchId) searchFailed = true;
		} finally {
			if (req === searchId) isSearching = false;
		}
	}

	function clearSearch() {
		searchId++;
		isSearching = false;
		searchFailed = false;
		searchQuery = '';
		searchedKeyword = '';
		hasSearched = false;
		results = [];
		expanded = new Set();
	}

	function toggle(set: Set<string>, k: string) {
		const next = new Set(set);
		if (next.has(k)) next.delete(k);
		else next.add(k);
		return next;
	}

	function navigateTo(item: SearchItem) {
		const href = bookSearchResultHref(item);
		if (href) goto(href);
	}

	function speechFailed(k: string, error: string) {
		if (speakingKey === k) speakingKey = null;
		ui.toast(error === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error');
	}

	function toggleSpeak(item: SearchItem) {
		const k = keyOf(item);
		if (speakingKey === k) {
			stopSpeech();
			speakingKey = null;
			return;
		}
		speak(htmlToSpeech(item.full_detail), { onstart: () => (speakingKey = k), onend: () => speakingKey === k && (speakingKey = null), onerror: (err) => speechFailed(k, err) });
	}

	async function openChapterSearch(id: number) {
		closeChapterSearch();
		chapterSearchId = id;
		await tick();
		chapterInput?.focus();
	}

	function closeChapterSearch() {
		chapterSearchReq++;
		chapterLoading = false;
		chapterFailed = false;
		chapterSearchId = null;
		chapterQuery = '';
		chapterSearched = '';
		chapterResults = [];
		chapterExpanded = new Set();
		if (speakingKey?.startsWith('chap-')) {
			stopSpeech();
			speakingKey = null;
		}
	}

	async function handleChapterSearch(chapter: Chapter) {
		const q = chapterQuery.trim();
		const req = ++chapterSearchReq;
		chapterFailed = false;
		if (!q) {
			chapterLoading = false;
			chapterResults = [];
			chapterSearched = '';
			return;
		}
		chapterLoading = true;
		chapterSearched = q;
		chapterResults = [];
		try {
			const found = await searchBooks(q, chapterIds([chapter]));
			if (req === chapterSearchReq) chapterResults = found;
		} catch (e) {
			console.error('Chapter search failed:', e);
			if (req === chapterSearchReq) chapterFailed = true;
		} finally {
			if (req === chapterSearchReq) chapterLoading = false;
		}
	}

	function toggleChapterSpeak(item: SearchItem) {
		const k = `chap-${keyOf(item)}`;
		if (speakingKey === k) {
			stopSpeech();
			speakingKey = null;
			return;
		}
		speak(htmlToSpeech(item.full_detail), { onstart: () => (speakingKey = k), onend: () => speakingKey === k && (speakingKey = null), onerror: (err) => speechFailed(k, err) });
	}

	const copied = () => ui.toast('Link berhasil disalin!', 'success');

	function shareBook() {
		const text = `Baca Buku "${bookTitle}" di`;
		shareOrCopy({ title: `Baca Buku "${bookTitle}"`, text, url: location.href }, `${text}\n${location.href}`, copied);
	}

	function shareChapter(chapter: Chapter) {
		const url = `${location.origin}${location.pathname}?title=${encodeURIComponent(bookTitle)}&chapterId=${chapter.id}`;
		shareOrCopy({ title: 'Buku', text: `${bookTitle} - ${chapter.title}`, url }, `Lihat "${chapter.title}" di\n${url}`, copied);
	}

	function addToBookmark() {
		bookmarks.open({ type: 3, title: bookTitle, bookLink: { bookId: Number(bookId) } });
	}
</script>

<!-- No chapters (a deleted book or a wrong link): keep the page out of search results. -->
<Seo noindex={chapters?.length === 0} title={book?.title ? `${book.title} - Buku` : 'Detail Buku'} path="/books/{bookId}" description={book?.title ? `Baca buku "${book.title}" di Master Lu Indonesia: daftar isi lengkap dan pencarian di dalam buku.` : ''} />

<svelte:window onclick={(e) => showMenu && !(e.target as HTMLElement).closest('[data-menu]') && (showMenu = false)} />

<div class="relative flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<header class="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-4 dark:border-gray-700">
		<div class="flex items-center gap-4">
			<button aria-label="Kembali" onclick={goBack} class="flex items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconBack class="h-6 w-6 text-black dark:text-white" />
			</button>
			<h1 class="text-lg font-semibold text-black dark:text-white">Detail Buku</h1>
		</div>
		<div class="flex items-center gap-3">
			<button aria-label={isBookmarked ? 'Sudah di-bookmark' : 'Bookmark'} onclick={addToBookmark} class="p-1">
				{#if isBookmarked}<IconStar class="h-6 w-6 text-yellow-500" />{:else}<IconStarOutline class="h-6 w-6 text-black dark:text-white" />{/if}
			</button>
			<button aria-label="Bagikan buku" onclick={shareBook} class="p-1">
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
			<div class="relative" data-menu>
				<button aria-label="Menu" onclick={() => (showMenu = !showMenu)} class="p-1">
					<IconDots class="h-6 w-6 text-black dark:text-white" />
				</button>
				{#if showMenu}
					<div class="absolute right-0 z-20 mt-2 w-48 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
						<button
							onclick={() => ((showMenu = false), (showFind = true))}
							class="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-black hover:bg-gray-50 dark:text-white dark:hover:bg-gray-700"
						>
							<IconSearch class="h-5 w-5" /><span>Cari di Halaman</span>
						</button>
					</div>
				{/if}
			</div>
		</div>
	</header>

	<FindInPage bind:isOpen={showFind} targetSelector="#book-content" />

	<div id="book-content" bind:this={container} class="flex-1 overflow-y-auto">
		<div class="flex items-center gap-4 px-4 py-6">
			<img src={bookCover} alt={bookTitle} width="96" height="128" class="h-32 w-24 shrink-0 rounded-xl object-cover" />
			<h2 class="font-semibold text-black dark:text-white" style:font-size="{fontSize + 4}px">{chapters === null ? '' : bookTitle}</h2>
		</div>

		<div class="px-4 pb-4">
			<div class="flex items-center gap-2 rounded-md bg-white px-3 py-2 ring-1 ring-gray-300 focus-within:ring-2 focus-within:ring-primary dark:bg-gray-900 dark:ring-gray-700">
				<input
					bind:value={searchQuery}
					type="text"
					aria-label="Cari dalam buku ini"
					placeholder="Cari dalam buku ini..."
					onkeyup={(e) => e.key === 'Enter' && handleSearch()}
					class="flex-1 bg-transparent py-1 text-black placeholder-gray-500 outline-none dark:text-white dark:placeholder-gray-400"
				/>
				{#if searchQuery.trim()}
					<button onclick={handleSearch} class="rounded-md bg-primary px-2.5 py-1.5 text-sm font-medium text-black hover:bg-primary/90">Cari</button>
				{/if}
			</div>
		</div>

		<div class="px-4 pb-24">
			{#if hasSearched}
				<div class="mb-4 flex items-center justify-between">
					<p class="text-sm tracking-wide text-gray-500 uppercase dark:text-gray-400">HASIL PENCARIAN "{searchedKeyword}"</p>
					<button onclick={clearSearch} class="text-sm text-black hover:underline dark:text-primary">Kembali</button>
				</div>
				{#if isSearching}
					<div class="flex justify-center py-8"><IconLoading class="h-8 w-8 animate-spin text-gray-500 dark:text-gray-400" /></div>
				{:else if results.length > 0}
					<div class="space-y-4">
						{#each results as item (keyOf(item))}
							<BookSearchResultCard
								{item}
								{fontSize}
								keyword={searchedKeyword}
								expanded={expanded.has(keyOf(item))}
								speaking={speakingKey === keyOf(item)}
								ontoggle={() => (expanded = toggle(expanded, keyOf(item)))}
								onnavigate={() => navigateTo(item)}
								onspeak={() => toggleSpeak(item)}
							/>
						{/each}
					</div>
				{:else if searchFailed}
					<div class="flex flex-col items-center gap-3 py-8">
						<p class="text-center text-gray-500 dark:text-gray-400">Pencarian gagal</p>
						<button onclick={handleSearch} class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-black hover:bg-primary/90">Coba lagi</button>
					</div>
				{:else}
					<p class="py-8 text-center text-gray-500 dark:text-gray-400">Tidak ada hasil ditemukan</p>
				{/if}
			{:else if chapters === null}
				<div class="flex justify-center py-12"><IconLoading class="h-8 w-8 animate-spin text-[#bf9638]" /></div>
			{:else if chapters.length === 0}
				<div class="flex flex-col items-center justify-center py-32">
					<div class="relative mb-4 flex h-32 w-32 items-center justify-center rounded-full border-2 border-gray-200 dark:border-gray-700">
						<IconPackage class="h-16 w-16 text-gray-300 dark:text-gray-600" />
						<div class="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-gray-800">
							<IconCancel class="h-6 w-6 text-gray-300 dark:text-gray-600" />
						</div>
					</div>
					<p class="font-medium text-gray-500 dark:text-gray-400">{loadFailed ? 'Gagal memuat data' : 'Data tidak tersedia'}</p>
					{#if loadFailed}
						<button onclick={() => load(bookId, true)} class="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-black hover:bg-primary/90">Coba lagi</button>
					{/if}
				</div>
			{:else}
				<h3 class="mb-4 font-semibold text-black dark:text-white" style:font-size="{fontSize + 2}px">Daftar Isi</h3>
				{#each chapters as chapter (chapter.id)}
					<div id="chapter-{chapter.id}" class="mb-4">
						{#if chapterSearchId !== chapter.id}
							<div class="flex items-center justify-between py-2">
								<h4 class="font-semibold text-black dark:text-white" style:font-size="{fontSize}px">{chapter.title}</h4>
								<div class="flex shrink-0 items-center gap-2">
									<button aria-label="Bagikan bab" onclick={() => shareChapter(chapter)} class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
										<IconShare class="h-6 w-6 text-black dark:text-white" />
									</button>
									<button aria-label="Cari dalam bab" onclick={() => openChapterSearch(chapter.id)} class="p-1">
										<IconSearch class="h-6 w-6 text-black dark:text-white" />
									</button>
								</div>
							</div>
						{:else}
							<div class="flex items-center gap-3 py-2">
								<input
									bind:this={chapterInput}
									bind:value={chapterQuery}
									type="text"
									aria-label="Cari dalam bab ini"
									placeholder="Cari dalam bab ini..."
									onkeyup={(e) => e.key === 'Enter' && handleChapterSearch(chapter)}
									class="flex-1 border-b border-gray-300 bg-transparent py-1 text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:text-white"
								/>
								{#if chapterQuery.trim()}
									<button onclick={() => handleChapterSearch(chapter)} class="rounded bg-primary px-3 py-1 text-sm font-medium text-black hover:bg-primary/90">Cari</button>
								{/if}
								<button aria-label="Tutup pencarian bab" onclick={closeChapterSearch} class="p-1">
									<IconClose class="h-6 w-6 text-black dark:text-white" />
								</button>
							</div>

							{#if chapterLoading}
								<div class="flex justify-center py-8"><IconLoading class="h-8 w-8 animate-spin text-gray-500 dark:text-gray-400" /></div>
							{:else if chapterResults.length > 0}
								<div class="mb-4 space-y-4">
									{#each chapterResults as item (keyOf(item))}
										<BookSearchResultCard
											{item}
											{fontSize}
											keyword={chapterSearched}
											expanded={chapterExpanded.has(keyOf(item))}
											speaking={speakingKey === `chap-${keyOf(item)}`}
											ontoggle={() => (chapterExpanded = toggle(chapterExpanded, keyOf(item)))}
											onnavigate={() => navigateTo(item)}
											onspeak={() => toggleChapterSpeak(item)}
										/>
									{/each}
								</div>
							{:else if chapterFailed}
								<div class="flex flex-col items-center gap-3 py-8">
									<p class="text-center text-gray-500 dark:text-gray-400">Pencarian gagal</p>
									<button onclick={() => handleChapterSearch(chapter)} class="rounded bg-primary px-3 py-1 text-sm font-medium text-black hover:bg-primary/90">Coba lagi</button>
								</div>
							{:else if chapterSearched && chapterQuery.trim()}
								<p class="py-8 text-center text-gray-500 dark:text-gray-400">Tidak ada hasil ditemukan</p>
							{/if}
						{/if}

						{#if chapterSearchId !== chapter.id || chapterResults.length === 0}
							{#each chapter.sub_chapters ?? [] as sub (sub.id)}
								<ChapterItem chapter={sub} {fontSize} level={1} />
							{/each}
						{/if}
					</div>
				{/each}
			{/if}
		</div>
	</div>

	<FabZoom
		bind:isOpen={fabOpen}
		class="absolute right-4 bottom-4 z-10"
		onzoomin={() => (fontSize = Math.min(fontSize + 2, 28))}
		onzoomout={() => (fontSize = Math.max(fontSize - 2, 12))}
		onscrolltop={() => container?.scrollTo({ top: 0, behavior: 'smooth' })}
	/>
</div>
