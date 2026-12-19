<script lang="ts" module>
	import type { BookmarkDraft } from '#lib/stores/bookmark.svelte.js';
	import type { ChapterImage } from '#lib/api/books.js';

	/** One page of a chapter: HTML to show, plain text (`content_wa`) to copy / read aloud. */
	export interface ReaderPage {
		content: string;
		content_wa: string;
		page: number;
	}

	export interface ReaderChapter {
		pages: ReaderPage[];
		/** Header title (the chapter). */
		title: string;
		/** What the chapter belongs to (book title, or the chapter again): share, bookmark and video titles. */
		name: string;
		videoCategoryId: number | null;
		/** Page with the chapter's own video above its text, for a chapter linked to a YouTube video instead of a video group. */
		videoHref?: string | null;
		/** Pictures shown above the text, on every page of the chapter. */
		images?: ChapterImage[];
	}

	// The first reader on a page load is the one being hydrated: it renders every page of the chapter
	// (as the prerendered HTML has them, for search engines and AI tools), then switches to one page at
	// a time once mounted. Readers opened later start paged.
	let hydrated = false;
</script>

<script lang="ts">
	// The paged reader of the Nuxt pages/book/[chapterId].vue, shared by books and Topik 2: one page at a
	// time, menu (search in the chapter, bookmark, go to page, share), swipe / arrows between pages,
	// read aloud (continues to the next page), copy, related video, zoom FAB, collapsible bottom bar.
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ChapterImages from './ChapterImages.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { bookmarks } from '#lib/stores/bookmark.svelte.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import { markWords, processHtmlForDisplay, shareOrCopy, stripHtml } from '#lib/utils/bookHtml.js';
	import { speak, stopSpeech } from '#lib/utils/speech.js';
	import IconImage from '~icons/mdi/image';
	import IconImageText from '~icons/mdi/image-text';
	import IconText from '~icons/mdi/text-long';
	import IconBack from '~icons/mdi/arrow-left';
	import IconNext from '~icons/mdi/arrow-right';
	import IconDots from '~icons/mdi/dots-vertical';
	import IconSearch from '~icons/mdi/magnify';
	import IconStar from '~icons/mdi/star';
	import IconStarOutline from '~icons/mdi/star-outline';
	import IconPage from '~icons/mdi/book-open-page-variant';
	import IconShare from '~icons/mdi/share-variant';
	import IconClose from '~icons/mdi/close';
	import IconLoading from '~icons/mdi/loading';
	import IconVoice from '~icons/mdi/account-voice';
	import IconVoiceOff from '~icons/mdi/account-voice-off';
	import IconCopy from '~icons/mdi/content-copy';
	import IconPlay from '~icons/mdi/play';
	import IconChevronUp from '~icons/mdi/chevron-up';
	import IconChevronDown from '~icons/mdi/chevron-down';
	import IconAlert from '~icons/mdi/alert-circle-outline';

	let {
		chapterId,
		load: loadChapter,
		bookmarkType,
		bookmarkDraft,
		backTo = '/',
		initial = null
	}: {
		chapterId: string;
		/** Fetches the chapter (throws on failure). */
		load: (id: string) => Promise<ReaderChapter>;
		/** Bookmark type: the star is filled when a bookmark of this type has the chapter's `name`. */
		bookmarkType: number;
		bookmarkDraft: (page: number, chapter: ReaderChapter) => BookmarkDraft;
		/** Back target when there is no in-app history. */
		backTo?: string;
		/** The chapter already loaded (prerendered): shown at once, `load` still runs on mount. */
		initial?: ReaderChapter | null;
	} = $props();

	// svelte-ignore state_referenced_locally
	let chapter = $state<ReaderChapter | null>(initial);
	let contents = $derived(chapter?.pages ?? []);
	// svelte-ignore state_referenced_locally
	let loading = $state(!initial);
	let allPages = $state(!hydrated);
	onMount(() => {
		hydrated = true;
		allPages = false;
	});
	let failed = $state('');
	let loadId = 0;
	let index = $state(0);
	let fontSize = $state(18);

	let menuOpen = $state(false);
	let toolsOpen = $state(false);
	let navHidden = $state(false);
	let pageModalOpen = $state(false);
	let selectedPage = $state(1);
	let contentEl = $state<HTMLElement | null>(null);

	let searchMode = $state(false);
	let searchQuery = $state('');
	let searched = $state('');
	let searchInput = $state<HTMLInputElement | null>(null);
	let highlightTerm = $state('');
	let speaking = $state(false);

	const current = $derived(contents[index]);
	const total = $derived(contents.length);
	const lastPage = $derived(contents[contents.length - 1]?.page || total);
	const name = $derived(chapter?.name ?? '');
	const isBookmarked = $derived(!!name && bookmarks.isBookmarked(bookmarkType, name));
	const videoEnabled = $derived(!loading && (chapter?.videoCategoryId != null || !!chapter?.videoHref));

	const html = $derived.by(() => {
		if (!current) return '';
		const processed = processHtmlForDisplay(current.content);
		return highlightTerm ? markWords(processed, highlightTerm) : processed;
	});

	const results = $derived.by(() => {
		const q = searched.toLowerCase();
		if (!q) return [];
		const out: { pageIndex: number; html: string }[] = [];
		contents.forEach((c, i) => {
			const text = stripHtml(c.content);
			const lower = text.toLowerCase();
			const at = lower.indexOf(q);
			if (at === -1) return;
			const start = Math.max(0, at - 50);
			const end = Math.min(text.length, at + q.length + 100);
			let snippet = text.substring(start, end);
			if (start > 0) snippet = '...' + snippet;
			if (end < text.length) snippet += '...';
			const m = snippet.toLowerCase().indexOf(q);
			const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
			out.push({
				pageIndex: i,
				html: esc(snippet.slice(0, m)) + '<mark class="bg-yellow-300">' + esc(snippet.slice(m, m + q.length)) + '</mark>' + esc(snippet.slice(m + q.length))
			});
		});
		return out;
	});

	/** `keep`: the chapter on screen is this one (from `initial`): no spinner in between. */
	async function load(id: string, keep = false) {
		const req = ++loadId;
		stop();
		if (!keep) {
			loading = true;
			chapter = null;
			index = 0;
			imageIndex = 0;
			wantsText = false;
			highlightTerm = '';
		}
		failed = '';
		bookmarks.fetchByType(bookmarkType);
		try {
			const data = await loadChapter(id);
			if (req !== loadId) return;
			chapter = data;
			highlightTerm = page.url.searchParams.get('q') ?? '';
			const p = parseInt(page.url.searchParams.get('page') ?? '', 10);
			if (!Number.isNaN(p)) {
				const i = data.pages.findIndex((c) => c.page === p);
				if (i !== -1) index = i;
			}
			if (index > 0 || highlightTerm) wantsText = true;
		} catch (e) {
			console.error('Failed to load contents', e);
			if (req === loadId) failed = audio2ErrorHint(e);
		} finally {
			if (req === loadId) loading = false;
		}
	}
	let firstLoad = true;
	$effect(() => {
		const id = chapterId;
		untrack(() => {
			load(id, firstLoad && !!initial);
			firstLoad = false;
		});
	});

	// Leaving a page (or the chapter) stops reading aloud, except when reading moves on by itself.
	let autoNext = false;
	$effect(() => {
		void index;
		untrack(() => {
			if (autoNext) autoNext = false;
			else stop();
		});
	});
	onDestroy(stop);

	const goBack = () => appBack(backTo);

	function scrollTop() {
		contentEl?.scrollTo({ top: 0, behavior: 'smooth' });
	}
	function next() {
		if (index < total - 1) {
			index++;
			scrollTop();
		}
	}
	function prev() {
		if (index > 0) {
			index--;
			scrollTop();
		}
	}

	// Pictures, text, or both: the reader's choice, the same for every chapter with pictures.
	type ImageView = 'images' | 'text' | 'both';
	const IMAGES_KEY = 'readerImages';
	const IMAGE_VIEWS: { value: ImageView; label: string; icon: typeof IconText }[] = [
		{ value: 'images', label: 'Gambar', icon: IconImage },
		{ value: 'text', label: 'Teks', icon: IconText },
		{ value: 'both', label: 'Gambar + teks', icon: IconImageText }
	];
	// null until the saved choice is known: prerendered pages keep the space but load no picture.
	let savedView = $state<ImageView | null>(null);
	onMount(() => {
		try {
			const v = localStorage.getItem(IMAGES_KEY);
			// 'hidden': saved when there were only two tabs.
			savedView = v === 'images' || v === 'text' ? v : v === 'hidden' ? 'text' : 'both';
		} catch {
			savedView = 'both';
		}
	});
	const images = $derived(chapter?.images ?? []);
	// The reader went to a place in the text (a search hit, a page): not hidden behind the pictures.
	let wantsText = $state(false);
	const view = $derived.by((): ImageView => {
		if (!images.length) return 'text';
		return wantsText && savedView === 'images' ? 'text' : (savedView ?? 'both');
	});
	function setView(value: ImageView) {
		savedView = value;
		wantsText = false;
		// The pictures are at the top: without this, a tap halfway down the text seems to do nothing.
		if (value !== 'text') contentEl?.scrollTo({ top: 0 });
		try {
			localStorage.setItem(IMAGES_KEY, value);
		} catch {
			// Storage blocked: the choice lasts until the page is closed.
		}
	}
	let pictures = $state<{ next: () => void; prev: () => void } | null>(null);
	let imageIndex = $state(0);
	// The arrows of the bottom bar move what is on screen: the pictures, or the pages of the text.
	const nav = $derived(
		view === 'images'
			? { at: imageIndex, count: images.length, what: 'Gambar', label: `${imageIndex + 1}/${images.length}`, prev: () => pictures?.prev(), next: () => pictures?.next() }
			: { at: index, count: total, what: 'Halaman', label: total ? `${current?.page || index + 1}/${lastPage}` : '', prev, next }
	);

	// Swipe left / right between pages (not in search mode, nor on the pictures).
	let sx = 0;
	let sy = 0;
	let swiping = false;
	function touchStart(e: TouchEvent) {
		const t = e.touches[0];
		if (searchMode || !t || (e.target as Element).closest('[data-carousel]')) return;
		sx = t.clientX;
		sy = t.clientY;
		swiping = true;
	}
	function touchEnd(e: TouchEvent) {
		const t = e.changedTouches[0];
		if (!swiping || searchMode || !t) return;
		const dx = t.clientX - sx;
		if (Math.abs(dx) > 50 && Math.abs(t.clientY - sy) < 100) {
			if (dx > 0) prev();
			else next();
		}
		swiping = false;
	}

	function start() {
		const text = current?.content_wa?.replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim();
		if (!text) return;
		speaking = true;
		speak(text, {
			onend: () => {
				if (!speaking) return;
				if (index < total - 1) {
					autoNext = true;
					next();
					// Stays "speaking" during the pause, so Stop or leaving the page also cancels the next page.
					setTimeout(() => speaking && (current?.content_wa ? start() : (speaking = false)), 500);
				} else speaking = false;
			},
			onerror: (error) => {
				speaking = false;
				ui.toast(error === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error');
			}
		});
	}
	function stop() {
		stopSpeech();
		speaking = false;
	}
	const toggleSpeech = () => (speaking ? stop() : start());

	async function copyText() {
		if (!current?.content_wa) return;
		try {
			await navigator.clipboard.writeText(current.content_wa.replace(/\\n/g, '\n'));
			ui.toast('Berhasil disalin', 'success');
		} catch (e) {
			console.error('Failed to copy text', e);
			ui.toast('Gagal menyalin', 'error');
		}
	}

	function share() {
		menuOpen = false;
		if (!current) return;
		const url = `${location.origin}${location.pathname}?page=${current.page}`;
		const title = `${name} - Halaman ${current.page}`;
		shareOrCopy({ title, text: title, url }, `${title}\n${url}`, () => ui.toast('Link berhasil disalin!', 'success'));
	}

	function addBookmark() {
		menuOpen = false;
		if (chapter) bookmarks.open(bookmarkDraft(current?.page || 1, chapter));
	}

	function goToPage() {
		menuOpen = false;
		selectedPage = index + 1;
		pageModalOpen = true;
	}
	function confirmGoToPage() {
		index = selectedPage - 1;
		wantsText = true;
		pageModalOpen = false;
		scrollTop();
	}

	async function openSearch() {
		menuOpen = false;
		searchMode = true;
		searchQuery = '';
		searched = '';
		await tick();
		searchInput?.focus();
	}
	function closeSearch() {
		searchMode = false;
		searchQuery = '';
		searched = '';
	}
	function goToResult(i: number) {
		wantsText = true;
		highlightTerm = searchQuery || searched;
		index = i;
		closeSearch();
		scrollTop();
	}

	function openVideo() {
		const id = chapter?.videoCategoryId;
		if (id) goto(`/video/play/${id}?title=${encodeURIComponent(name || 'Video')}`);
		// That page shows the chapter's text too: open it at the page being read.
		else if (chapter?.videoHref) goto(index > 0 && current ? `${chapter.videoHref}?page=${current.page}` : chapter.videoHref);
	}
</script>


<svelte:window
	onclick={(e) => menuOpen && !(e.target as HTMLElement).closest('[data-menu]') && (menuOpen = false)}
	onkeydown={(e) => pageModalOpen && e.key === 'Escape' && (pageModalOpen = false)}
/>

{#snippet menu()}
	<div class="relative" data-menu>
		<button aria-label="Menu" onclick={() => (menuOpen = !menuOpen)} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconDots class="h-6 w-6 text-black dark:text-white" />
		</button>
		{#if menuOpen}
			<div class="absolute top-full right-0 z-20 mt-2 rounded-lg bg-white py-2 shadow-lg dark:bg-gray-800">
				<button class="flex w-full items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700" onclick={openSearch}>
					<IconSearch class="h-5 w-5 shrink-0 text-black dark:text-white" /><span class="whitespace-nowrap text-black dark:text-white">Pencarian</span>
				</button>
				<button class="flex w-full items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700" onclick={addBookmark}>
					{#if isBookmarked}<IconStar class="h-5 w-5 shrink-0 text-yellow-500" />{:else}<IconStarOutline class="h-5 w-5 shrink-0 text-black dark:text-white" />{/if}
					<span class="whitespace-nowrap text-black dark:text-white">Bookmark</span>
				</button>
				<button class="flex w-full items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700" onclick={goToPage}>
					<IconPage class="h-5 w-5 shrink-0 text-black dark:text-white" /><span class="whitespace-nowrap text-black dark:text-white">Pergi ke halaman</span>
				</button>
				<button class="flex w-full items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700" onclick={share}>
					<IconShare class="h-5 w-5 shrink-0 text-black dark:text-white" /><span class="whitespace-nowrap text-black dark:text-white">Share</span>
				</button>
			</div>
		{/if}
	</div>
{/snippet}

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	{#if !searchMode}
		<header class="flex min-h-16 shrink-0 items-center justify-between gap-1 border-b border-gray-200 py-2 pr-2 pl-4 dark:border-gray-700">
			<div class="flex min-w-0 flex-1 items-center gap-1">
				<button aria-label="Kembali" onclick={goBack} class="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
					<IconBack class="h-6 w-6 text-black dark:text-white" />
				</button>
				<h1 class="min-w-0 flex-1 truncate text-lg font-semibold text-black dark:text-white">{chapter?.title || name}</h1>
			</div>
			{#if images.length > 0}
				<!-- Icons as large as the menu dots; `before` keeps the tap area 44px high, like the menu button. -->
				<div class="flex h-9 shrink-0 rounded-[10px] bg-gray-100 p-[3px] dark:bg-gray-800" role="group" aria-label="Tampilan gambar">
					{#each IMAGE_VIEWS as v (v.value)}
						{@const active = view === v.value}
						<button
							aria-label={v.label}
							title={v.label}
							aria-pressed={active}
							onclick={() => setView(v.value)}
							class="relative flex w-9 items-center justify-center rounded-lg transition-colors before:absolute before:-inset-y-[7px] before:inset-x-0 {active
								? 'bg-primary text-black dark:bg-yellow-500'
								: 'text-gray-500 dark:text-gray-400'}"
						>
							<v.icon class="h-6 w-6" />
						</button>
					{/each}
				</div>
			{/if}
			{@render menu()}
		</header>
	{:else}
		<header class="flex min-h-16 shrink-0 items-center gap-2 border-b border-gray-200 py-2 pr-2 pl-4 dark:border-gray-700">
			<button aria-label="Tutup pencarian" onclick={closeSearch} class="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
				<IconClose class="h-6 w-6 text-black dark:text-white" />
			</button>
			<input
				bind:this={searchInput}
				bind:value={searchQuery}
				type="text"
				aria-label="Cari di bab ini"
				placeholder="Cari..."
				onkeyup={(e) => e.key === 'Enter' && (searched = searchQuery.trim())}
				class="flex-1 border-b border-gray-300 bg-transparent py-1 text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:text-white"
			/>
			{@render menu()}
		</header>
	{/if}

	{#if searchMode}
		<div bind:this={contentEl} class="flex-1 overflow-y-auto">
			{#if results.length > 0}
				<div class="divide-y divide-gray-200 dark:divide-gray-700">
					{#each results as r (r.pageIndex)}
						<button class="w-full px-4 py-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800" onclick={() => goToResult(r.pageIndex)}>
							<p class="text-sm leading-relaxed text-black dark:text-white">{@html r.html}</p>
							<p class="mt-2 text-right text-xs text-gray-500">Halaman {contents[r.pageIndex]?.page || r.pageIndex + 1}</p>
						</button>
					{/each}
				</div>
			{:else if searched && searchQuery}
				<p class="py-8 text-center text-gray-500">Tidak ada hasil ditemukan</p>
			{/if}
		</div>
	{:else}
		<div bind:this={contentEl} role="region" aria-label="Isi halaman" class="min-h-0 flex-1 {view === 'images' ? 'overflow-hidden' : 'overflow-y-auto px-4 py-6'}" ontouchstart={touchStart} ontouchend={touchEnd}>
			{#if view !== 'text'}
				<ChapterImages bind:this={pictures} bind:index={imageIndex} {images} title={chapter?.title || name} ready={savedView !== null} fill={view === 'images'} />
			{/if}
			{#if view === 'images'}
				<!-- Only the pictures -->
			{:else if allPages && contents.length > 1}
				{#each contents as c, i (i)}
					{#if i > 0}<p class="mt-8 mb-2 text-sm text-gray-500 dark:text-gray-400">Halaman {c.page}</p>{/if}
					<p class="leading-relaxed whitespace-pre-line text-black dark:text-white" style:font-size="{fontSize}px">{@html processHtmlForDisplay(c.content)}</p>
				{/each}
			{:else if current}
				<p class="leading-relaxed whitespace-pre-line text-black dark:text-white" style:font-size="{fontSize}px">{@html html}</p>
			{:else if loading}
				<div class="flex justify-center py-8"><IconLoading class="h-8 w-8 animate-spin text-gray-500" /></div>
			{:else if failed}
				<div class="flex flex-col items-center px-2 py-10 text-center" role="alert">
					<IconAlert class="mb-2 h-11 w-11 text-gray-400 dark:text-gray-500" aria-hidden="true" />
					<p class="text-lg font-medium text-black dark:text-white">Gagal memuat konten</p>
					<p class="mt-1 max-w-xs text-sm text-gray-500 dark:text-gray-400">{failed}</p>
					<button onclick={() => load(chapterId)} class="mt-4 min-h-11 rounded-full bg-primary px-5 py-2 font-medium text-black">Coba lagi</button>
				</div>
			{:else}
				<p class="py-8 text-center text-gray-500 dark:text-gray-400">Konten tidak tersedia</p>
			{/if}

			{#if highlightTerm}
				<div class="fixed bottom-24 left-4 z-10">
					<button aria-label="Hapus sorotan {highlightTerm}" onclick={() => (highlightTerm = '')} class="flex items-center gap-2 rounded-full bg-yellow-300 px-3 py-2 shadow-lg">
						<span class="text-sm text-black">{highlightTerm}</span>
						<IconClose class="h-4 w-4 text-black" />
					</button>
				</div>
			{/if}
		</div>
	{/if}

	<div class="relative shrink-0">
		{#if view !== 'images'}
			<FabZoom
				bind:isOpen={toolsOpen}
				class="absolute right-0 bottom-full z-10"
				onzoomin={() => (fontSize = Math.min(fontSize + 2, 28))}
				onzoomout={() => (fontSize = Math.max(fontSize - 2, 12))}
				onscrolltop={scrollTop}
			/>
		{/if}
		<button
			aria-label={navHidden ? 'Tampilkan navigasi' : 'Sembunyikan navigasi'}
			onclick={() => (navHidden = !navHidden)}
			class="absolute -top-6 left-1/2 z-10 flex h-6 w-12 -translate-x-1/2 before:absolute before:-inset-x-1 before:-top-3 before:-bottom-2 before:content-[''] items-center justify-center rounded-t-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900"
		>
			{#if navHidden}<IconChevronUp class="h-5 w-5 text-gray-600 dark:text-gray-400" />{:else}<IconChevronDown class="h-5 w-5 text-gray-600 dark:text-gray-400" />{/if}
		</button>
		<div class="overflow-hidden border-t border-gray-200 bg-white transition-all duration-300 dark:border-gray-700 dark:bg-gray-900 {navHidden ? 'max-h-0' : 'max-h-96'}">
			<div class="flex items-center justify-between px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
				<button aria-label="{nav.what} sebelumnya" onclick={nav.prev} disabled={nav.at === 0} class="flex h-11 w-11 items-center justify-center disabled:opacity-30">
					<IconBack class="h-6 w-6 text-black dark:text-white" />
				</button>
				<button aria-label={speaking ? 'Hentikan suara' : 'Bacakan'} onclick={toggleSpeech} class="flex h-11 w-11 items-center justify-center rounded-lg {speaking ? 'bg-primary' : 'bg-[#ffcb00]'}">
					{#if speaking}<IconVoiceOff class="h-5 w-5 text-[#221b00]" />{:else}<IconVoice class="h-5 w-5 text-[#221b00]" />{/if}
				</button>
				<span class="min-w-10 text-center text-black dark:text-white">{nav.label}</span>
				<button aria-label="Salin teks" onclick={copyText} class="flex h-11 w-11 items-center justify-center rounded-lg bg-[#ffcb00]">
					<IconCopy class="h-5 w-5 text-[#221b00]" />
				</button>
				<button
					aria-label="Video terkait"
					onclick={openVideo}
					disabled={!videoEnabled}
					class="flex h-11 w-11 items-center justify-center rounded-lg transition-opacity {videoEnabled ? 'bg-[#ffcb00] hover:bg-yellow-500' : 'cursor-not-allowed bg-gray-300 opacity-50 dark:bg-gray-600'}"
				>
					<IconPlay class="h-5 w-5 {videoEnabled ? 'text-[#221b00]' : 'text-gray-500 dark:text-gray-400'}" />
				</button>
				<button aria-label="{nav.what} berikutnya" onclick={nav.next} disabled={nav.at >= nav.count - 1} class="flex h-11 w-11 items-center justify-center disabled:opacity-30">
					<IconNext class="h-6 w-6 text-black dark:text-white" />
				</button>
			</div>
		</div>
	</div>
</div>

{#if pageModalOpen}
	<div class="fixed inset-0 z-50">
		<button aria-label="Tutup" class="absolute inset-0 bg-gray-900/75" transition:fade={{ duration: 150 }} onclick={() => (pageModalOpen = false)}></button>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="goto-title"
			class="absolute top-1/2 left-1/2 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800"
			transition:fade={{ duration: 150 }}
		>
			<h3 id="goto-title" class="mb-4 text-lg font-semibold text-black dark:text-white">Pergi ke Halaman</h3>
			<select
				bind:value={selectedPage}
				aria-label="Pilih halaman"
				class="mb-4 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-black dark:border-gray-600 dark:bg-gray-900 dark:text-white"
			>
				{#each contents as _, i (i)}
					<option value={i + 1}>Halaman {i + 1}</option>
				{/each}
			</select>
			<div class="flex justify-end gap-3">
				<button onclick={() => (pageModalOpen = false)} class="rounded-md px-3 py-1.5 text-sm font-medium text-primary ring-1 ring-primary ring-inset dark:text-yellow-400 dark:ring-yellow-400">Batal</button>
				<button onclick={confirmGoToPage} class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-black hover:bg-primary/90">Pergi</button>
			</div>
		</div>
	</div>
{/if}
