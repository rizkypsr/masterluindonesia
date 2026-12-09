<script lang="ts">
	// Port of the Nuxt pages/topics3/content/[chapterId].vue: the questions and answers of one chapter,
	// grouped by category chips on some chapters. Filter, expandable cards (copy, read aloud, bookmark
	// one question), related video, bookmark / share the chapter. ?itemId= opens and scrolls to a question.
	import { onDestroy, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { shareLink, ui } from '#lib/stores/ui.svelte.js';
	import { bookmarks } from '#lib/stores/bookmark.svelte.js';
	import Seo from '#lib/components/Seo.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import ExpandCard from '#lib/components/topics/ExpandCard.svelte';
	import { fetchTopic3Contents, type Topic3Category, type Topic3Item } from '#lib/api/topics.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import { markWords, processHtmlForDisplay } from '#lib/utils/bookHtml.js';
	import { copyText, formatWaText, htmlToText } from '#lib/utils/copy.js';
	import { speak, stopSpeech } from '#lib/utils/speech.js';
	import IconStar from '~icons/mdi/star';
	import IconStarOutline from '~icons/mdi/star-outline';
	import IconShare from '~icons/mdi/share-variant';
	import IconPlay from '~icons/mdi/play';
	import IconSearch from '~icons/mdi/magnify';
	import IconClose from '~icons/mdi/close';
	import IconCopy from '~icons/mdi/content-copy';
	import IconVoice from '~icons/mdi/account-voice';
	import IconStop from '~icons/mdi/stop';
	import IconBookmark from '~icons/mdi/bookmark-outline';
	import IconFile from '~icons/mdi/file-document-outline';

	const chapterId = $derived(page.params.chapterId ?? '');

	let chapterTitle = $state('');
	let categories = $state<Topic3Category[]>([]);
	let plain = $state<Topic3Item[]>([]);
	let videoCategoryId = $state<number | null>(null);
	let loading = $state(true);
	let error = $state('');
	let selected = $state<number | null>(null);
	let query = $state('');
	let expanded = $state(new Set<number>());
	let speakingId = $state<number | null>(null);
	let fontSize = $state(18);
	let fabOpen = $state(false);
	let scroller = $state<HTMLElement | null>(null);
	let loadId = 0;

	const highlight = $derived(page.url.searchParams.get('q') ?? '');
	const title = $derived(chapterTitle || page.url.searchParams.get('title') || 'Kumpulan Tanya Jawab');
	const isBookmarked = $derived(bookmarks.isBookmarked(6, title));
	const hasCategories = $derived(categories.length > 0);
	const items = $derived(hasCategories ? (categories.find((c) => c.id === selected)?.contents ?? []) : plain);

	const textOf = new Map<number, string>();
	const text = (i: Topic3Item) => {
		let t = textOf.get(i.id);
		if (t == null) textOf.set(i.id, (t = htmlToText(i.content)));
		return t;
	};
	/** Card summary: the question's heading ("1. Mimpi pintu terbuka.") and the start of the question. */
	const summaryOf = (i: Topic3Item) => {
		const t = text(i).replace(/\s+/g, ' ').trim();
		const at = t.search(/\bTanya\s*:/i);
		if (at > 0) return { head: t.slice(0, at).trim(), rest: t.slice(at).replace(/^Tanya\s*:\s*/i, '') };
		return { head: '', rest: t };
	};
	const preview = (i: Topic3Item) => {
		const t = text(i).replace(/\s+/g, ' ');
		return t.length > 100 ? `${t.slice(0, 100)}...` : t;
	};

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return q ? items.filter((i) => text(i).toLowerCase().includes(q)) : items;
	});

	const isCategory = (x: Topic3Category | Topic3Item): x is Topic3Category => 'name' in x && 'contents' in x;

	async function load(id: string) {
		const req = ++loadId;
		stop();
		loading = true;
		error = '';
		categories = [];
		plain = [];
		textOf.clear();
		chapterTitle = '';
		videoCategoryId = null;
		expanded = new Set();
		bookmarks.fetchByType(6);
		try {
			const data = await fetchTopic3Contents(id);
			if (req !== loadId) return;
			chapterTitle = data.chapter_title;
			videoCategoryId = data.video_category_id;
			const list = data.contents ?? [];
			if (list.length && isCategory(list[0])) categories = list.filter(isCategory);
			else plain = list.filter((x): x is Topic3Item => !isCategory(x));
			const itemId = Number(page.url.searchParams.get('itemId'));
			const owner = itemId ? categories.find((c) => c.contents.some((i) => i.id === itemId)) : undefined;
			selected = owner?.id ?? categories[0]?.id ?? null;
			if (itemId) {
				expanded = new Set([itemId]);
				loading = false;
				await tick();
				document.querySelector(`[data-item-id="${itemId}"]`)?.scrollIntoView({ block: 'start' });
			}
		} catch (e) {
			console.error('Failed to load Q&A contents', e);
			if (req === loadId) error = audio2ErrorHint(e);
		} finally {
			if (req === loadId) loading = false;
		}
	}

	$effect(() => {
		const id = chapterId;
		untrack(() => load(id));
	});

	function selectCategory(id: number) {
		selected = id;
		query = '';
		expanded = new Set();
		scroller?.scrollTo({ top: 0 });
	}

	function toggle(id: number) {
		const next = new Set(expanded);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		expanded = next;
	}

	function copy(i: Topic3Item) {
		copyText(i.content_wa ? formatWaText(i.content_wa) : text(i));
	}

	function stop() {
		stopSpeech();
		speakingId = null;
	}
	function toggleSpeech(i: Topic3Item) {
		if (speakingId === i.id) return stop();
		stopSpeech();
		const t = (i.content_wa ? formatWaText(i.content_wa) : text(i)).replace(/\*/g, '');
		if (!t) return;
		speakingId = i.id;
		speak(t, {
			onend: () => speakingId === i.id && (speakingId = null),
			onerror: (err) => {
				speakingId = null;
				ui.toast(err === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error');
			}
		});
	}
	onDestroy(stopSpeech);

	const bookmarkChapter = () => bookmarks.open({ type: 6, title, topic3Link: { contentId: Number(chapterId) } });
	const bookmarkItem = (i: Topic3Item) => bookmarks.open({ type: 6, title: preview(i), topic3Link: { contentId: Number(chapterId), itemId: i.id } });

	function share() {
		const url = new URL(location.pathname, location.origin);
		url.searchParams.set('title', title);
		shareLink(title, url.toString(), title);
	}

	function openVideo() {
		if (videoCategoryId) goto(`/video/play/${videoCategoryId}?title=${encodeURIComponent(title)}`);
	}
</script>

<Seo {title} path="/topics3/content/{chapterId}" description="{title}: tanya jawab Master Lu Jun Hong." />

<div class="relative flex h-full flex-col bg-gray-50 dark:bg-gray-900">
	<PageHeader {title} back={() => goBack('/topics3')}>
		{#snippet actions()}
			{#if videoCategoryId}
				<button aria-label="Video terkait" onclick={openVideo} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
					<IconPlay class="h-6 w-6 text-black dark:text-white" />
				</button>
			{/if}
			<button aria-label={isBookmarked ? 'Sudah di bookmark' : 'Bookmark'} onclick={bookmarkChapter} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				{#if isBookmarked}<IconStar class="h-6 w-6 text-yellow-500" />{:else}<IconStarOutline class="h-6 w-6 text-black dark:text-white" />{/if}
			</button>
			<button aria-label="Bagikan" onclick={share} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
		{/snippet}
	</PageHeader>

	<div class="shrink-0 bg-white px-4 py-3 dark:bg-gray-900">
		<label class="flex min-h-11 items-center gap-2 rounded-full bg-gray-100 px-4 dark:bg-gray-800">
			<IconSearch class="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
			<input
				bind:value={query}
				type="search"
				placeholder="Cari di tanya jawab ini"
				aria-label="Cari di tanya jawab ini"
				class="h-11 min-w-0 flex-1 bg-transparent text-black placeholder:text-gray-500 focus:outline-none dark:text-white [&::-webkit-search-cancel-button]:hidden"
			/>
			{#if query}
				<button aria-label="Hapus pencarian" onclick={() => (query = '')} class="-mr-2 flex h-11 w-11 items-center justify-center">
					<IconClose class="h-5 w-5 text-gray-500" />
				</button>
			{/if}
		</label>
		{#if hasCategories}
			<div class="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]" role="tablist" aria-label="Kategori">
				{#each categories as c (c.id)}
					<button
						role="tab"
						aria-selected={selected === c.id}
						onclick={() => selectCategory(c.id)}
						class="min-h-11 shrink-0 rounded-full px-4 font-medium transition-colors {selected === c.id
							? 'bg-primary text-black dark:bg-yellow-500'
							: 'bg-primary/30 text-black dark:bg-gray-700 dark:text-gray-200'}"
					>
						{c.name}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<div bind:this={scroller} class="flex-1 overflow-y-auto px-4 pt-2 pb-28">
		{#if error}
			<LoadError title="Gagal memuat tanya jawab" hint={error} onretry={() => load(chapterId)} />
		{:else if loading}
			<div class="space-y-3" aria-hidden="true">
				{#each { length: 5 } as _, i (i)}
					<div class="h-20 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800"></div>
				{/each}
			</div>
		{:else if items.length === 0}
			<div class="px-6 py-12 text-center">
				<IconFile class="mx-auto mb-2 h-12 w-12 text-gray-400" />
				<p class="text-gray-500 dark:text-gray-400">Belum ada konten</p>
			</div>
		{:else if filtered.length === 0}
			<div class="px-6 py-12 text-center">
				<p class="font-medium text-black dark:text-white">Tidak ada hasil untuk "{query.trim()}"</p>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
					{hasCategories ? 'Pencarian hanya di kategori yang dipilih. Coba kategori lain atau kata yang lebih umum.' : 'Coba kata lain yang lebih umum, atau periksa ejaannya.'}
				</p>
			</div>
		{:else}
			<div class="space-y-3">
				{#each filtered as item (item.id)}
					{@const open = expanded.has(item.id)}
					<ExpandCard itemId={item.id} expanded={open} ontoggle={() => toggle(item.id)} {fontSize}>
						{#snippet summary()}
							{@const sm = summaryOf(item)}
							{#if sm.head}<span class="block font-bold">{sm.head}</span>{/if}
							{#if !(open && sm.head)}<span class="mt-0.5 line-clamp-2 {sm.head ? 'text-gray-600 dark:text-gray-300' : 'font-bold'}">{sm.rest}</span>{/if}
						{/snippet}
						<div>{@html markWords(processHtmlForDisplay(item.content), highlight)}</div>
						{#snippet actions()}
							<button onclick={() => copy(item)} class="flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
								<IconCopy class="h-4 w-4" /><span>Salin</span>
							</button>
							<button
								onclick={() => toggleSpeech(item)}
								class="flex min-h-11 items-center gap-1.5 rounded-lg px-3 hover:bg-gray-100 dark:hover:bg-gray-700 {speakingId === item.id ? 'text-[#8f6d1e] dark:text-yellow-400' : 'text-gray-700 dark:text-gray-300'}"
							>
								{#if speakingId === item.id}<IconStop class="h-4 w-4" /><span>Stop</span>{:else}<IconVoice class="h-4 w-4" /><span>Bacakan</span>{/if}
							</button>
							<button onclick={() => bookmarkItem(item)} class="flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
								<IconBookmark class="h-4 w-4" /><span>Bookmark</span>
							</button>
						{/snippet}
					</ExpandCard>
				{/each}
			</div>
		{/if}
	</div>

	<div class="pointer-events-none absolute inset-x-0 bottom-0">
		<FabZoom
			bind:isOpen={fabOpen}
			class="pointer-events-auto absolute right-4 bottom-4"
			onzoomin={() => (fontSize = Math.min(fontSize + 2, 26))}
			onzoomout={() => (fontSize = Math.max(fontSize - 2, 12))}
			onscrolltop={() => scroller?.scrollTo({ top: 0, behavior: 'smooth' })}
		/>
	</div>
</div>
