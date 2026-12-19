<script lang="ts">
	// Search v2 results with the shared controls: Semua / Judul / Isi, "Tambah kata" and "Sembunyikan
	// kata" chips, sort, result list by hit type, "Muat lagi" paging, and empty / error states (a 422
	// shows the API's own message). Used by /search and by the search box of single pages; the parent
	// owns `q` and the endpoint filters, the panel owns the rest (bindable, so /search can keep it in
	// the URL).
	import { untrack } from 'svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import {
		MAX_CHIPS,
		canSearch as canSearchIn,
		hasSearchableWord,
		hitHref,
		hitKind,
		hitTitle,
		hitWhere,
		markWords,
		safeSnippet,
		searchErrorMessage,
		searchV2,
		sortOptions,
		type PartialHit,
		type SearchFacets,
		type SearchFilters,
		type SearchHit,
		type SearchIn,
		type SearchKind,
		type SearchSort
	} from '#lib/api/searchV2.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import IconArrow from '~icons/mdi/arrow-right';
	import IconPause from '~icons/mdi/pause-circle';
	import IconPlay from '~icons/mdi/play-circle';
	import IconShare from '~icons/mdi/share-variant';
	import { shareLink, ui } from '#lib/stores/ui.svelte.js';
	import { fetchDetail } from '#lib/api/audio2.js';
	import { fetchTopic2Contents, fetchTopic3Contents, fetchTopicContents } from '#lib/api/topics.js';
	import { fetchChapterContents } from '#lib/api/books.js';
	import { highlightHtml, plainText } from '#lib/utils/audio2.js';
	import { speak, stopSpeech } from '#lib/utils/speech.js';
	import IconCopy from '~icons/mdi/content-copy';
	import IconVoice from '~icons/mdi/account-voice';
	import IconStop from '~icons/mdi/stop';
	import IconClose from '~icons/mdi/close';
	import IconPlus from '~icons/mdi/plus';
	import IconTune from '~icons/mdi/tune-variant';
	import IconSpinner from '~icons/svg-spinners/ring-resize';

	let {
		kind,
		q,
		filters = {},
		inMode = $bindable('all'),
		include = $bindable([]),
		exclude = $bindable([]),
		sort = $bindable('relevance'),
		onfacets,
		emptyHint = 'Ketik kata yang dicari, minimal 3 huruf.'
	}: {
		kind: SearchKind;
		q: string;
		filters?: SearchFilters;
		inMode?: SearchIn;
		include?: string[];
		exclude?: string[];
		sort?: SearchSort;
		onfacets?: (f: SearchFacets | undefined) => void;
		emptyHint?: string;
	} = $props();

	let items = $state<SearchHit[]>([]);
	let total = $state(0);
	// Audio: segments with only some of the words, and typed words that were not searched.
	let partial = $state<PartialHit[]>([]);
	let ignored = $state<string[]>([]);
	let page = $state(1);
	let loading = $state(false);
	let searched = $state(false);
	let error = $state('');
	let invalid = $state(''); // the API's 422 message
	let moreError = $state('');
	let ctrl: AbortController | null = null;

	// A 404 here means the search endpoint itself is missing (not deployed), not a deleted item.
	const failHint = (e: unknown) =>
		(e as { status?: number })?.status === 404 ? 'Pencarian ini belum tersedia di server. Coba lagi nanti.' : audio2ErrorHint(e);

	const canSearch = $derived(canSearchIn(kind, q, include));
	const status = $derived(
		!canSearch
			? ''
			: loading && !items.length
				? 'Mencari…'
				: invalid || (error ? `Pencarian gagal. ${error}` : searched ? (total ? `${total.toLocaleString('id-ID')} hasil` : 'Tidak ada hasil') : '')
	);
	const sorts = $derived(sortOptions(kind));

	async function load(p: number) {
		ctrl?.abort();
		const c = (ctrl = new AbortController());
		loading = true;
		moreError = '';
		if (p === 1) {
			error = '';
			invalid = '';
		}
		try {
			const res = await searchV2(kind, { q, include, exclude, in: inMode, sort, page: p, filters }, c.signal);
			if (c.signal.aborted) return;
			items = p === 1 ? res.items : [...items, ...res.items];
			total = res.total;
			if (p === 1) {
				partial = res.partial ?? [];
				ignored = res.ignored ?? [];
			}
			page = p;
			searched = true;
			if (p === 1) onfacets?.(res.facets);
		} catch (e) {
			if (c.signal.aborted) return;
			console.error('Search failed', e);
			const msg = searchErrorMessage(e);
			if (p > 1) moreError = msg ?? failHint(e);
			else if (msg) {
				invalid = msg;
				items = partial = [];
				total = 0;
			} else {
				error = failHint(e);
				items = partial = [];
			}
		} finally {
			if (ctrl === c) loading = false;
		}
	}

	// New search whenever the query, a filter or a control changes (typing is debounced).
	let timer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		const key = JSON.stringify([kind, q, filters, inMode, include, exclude, sort]);
		void key;
		untrack(() => {
			clearTimeout(timer);
			if (!canSearch) {
				ctrl?.abort();
				items = partial = [];
				total = 0;
				searched = false;
				loading = false;
				error = invalid = '';
				onfacets?.(undefined);
				return;
			}
			timer = setTimeout(() => load(1), 300);
		});
		return () => clearTimeout(timer);
	});

	// ---------------- Word chips ----------------
	let wordsOpen = $state(untrack(() => include.length + exclude.length > 0));
	let incDraft = $state('');
	let excDraft = $state('');
	let chipError = $state('');

	function addChip(list: 'include' | 'exclude') {
		const draft = (list === 'include' ? incDraft : excDraft).trim().replace(/\s+/g, ' ');
		if (!draft) return;
		const cur = list === 'include' ? include : exclude;
		if (!hasSearchableWord(draft)) return void (chipError = 'Kata terlalu pendek atau terlalu umum.');
		if (cur.length >= MAX_CHIPS) return void (chipError = `Maksimal ${MAX_CHIPS} kata.`);
		if (draft.length > 100) return void (chipError = 'Maksimal 100 karakter.');
		chipError = '';
		if (!cur.some((w) => w.toLowerCase() === draft.toLowerCase())) {
			if (list === 'include') include = [...include, draft];
			else exclude = [...exclude, draft];
		}
		if (list === 'include') incDraft = '';
		else excDraft = '';
	}
	const removeChip = (list: 'include' | 'exclude', w: string) =>
		list === 'include' ? (include = include.filter((x) => x !== w)) : (exclude = exclude.filter((x) => x !== w));

	const wordInput =
		'min-h-11 min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 text-black placeholder:text-gray-500 focus:border-primary focus:ring-2 focus:ring-primary dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-400';
	const inChoices: { value: SearchIn; label: string }[] = [
		{ value: 'all', label: 'Semua' },
		{ value: 'title', label: 'Judul' },
		{ value: 'content', label: 'Isi' }
	];

	// Result cards follow the old site's SearchResultCard (masterlu/app/components/search):
	// bold title, grey meta line, text, yellow play button when the hit has audio, arrow to the page.
	const cardTitle = (h: SearchHit) => (h.type === 'audio2' ? h.episode.title : hitTitle(h));
	const cardMeta = (h: SearchHit) =>
		h.type === 'audio2'
			? [h.episode.category.title, h.caller_label, h.timestamp_formatted].filter(Boolean).join(' · ')
			: [hitKind(h), hitWhere(h)].filter(Boolean).join(' · ');
	const hitKey = (h: SearchHit) => `${h.type}-${h.id}-${'category' in h && h.type.startsWith('topic1') ? h.category.id : ''}`;
	function hitAudio(h: SearchHit): { url: string; at: number } | null {
		if (h.type === 'audio2') return { url: h.episode.url, at: h.timestamp };
		if (h.type === 'topic1' && h.audio?.url) return { url: h.audio.url, at: h.timestamp ?? 0 };
		return null;
	}

	// Share one hit: its page link, with the title, meta and bracketed segment title as the text.
	function shareHit(h: SearchHit) {
		const title = cardTitle(h) ?? hitKind(h);
		const text = [title, cardMeta(h), h.type === 'audio2' && h.title ? `[${h.title}]` : ''].filter(Boolean).join('\n');
		shareLink(title, new URL(hitHref(h, q), location.origin).toString(), text);
	}

	// One player for the whole list: playing another hit stops the current one.
	let player: HTMLAudioElement | null = null;
	let playingKey = $state<string | null>(null);
	function togglePlay(h: SearchHit) {
		const a = hitAudio(h);
		if (!a) return;
		const key = hitKey(h);
		if (player && playingKey === key) {
			player.pause();
			return;
		}
		player?.pause();
		player = new Audio(a.url);
		player.currentTime = a.at;
		const p = player;
		p.onplay = () => (playingKey = key);
		p.onpause = p.onended = () => {
			if (player === p) playingKey = null;
		};
		p.play().catch(() => (playingKey = null));
	}
	$effect(() => () => player?.pause());

	// Tapping a card opens its full text in place, like the old site (tap again to close). The text
	// is not in the search response: it is fetched from the hit's own page API on first open.
	// Hits that are only a title (a chapter, a book, a category, a video) show their snippet.
	const sources = new Map<string, Promise<unknown>>();
	const once = <T,>(key: string, load: () => Promise<T>) => {
		if (!sources.has(key)) sources.set(key, load().catch((e) => (sources.delete(key), Promise.reject(e))));
		return sources.get(key) as Promise<T>;
	};
	async function loadFull(h: SearchHit): Promise<string> {
		switch (h.type) {
			case 'audio2': {
				const d = await once(`a${h.episode.id}`, () => fetchDetail(h.episode.id));
				const seg = d.callers.flatMap((c) => c.segments).find((x) => x.id === h.id);
				return seg?.content ?? '';
			}
			case 'topic1': {
				const list = await once(`t1-${h.category.id}`, () => fetchTopicContents(h.category.id));
				const c = list.find((x) => x.id === h.id);
				return c ? [c.description ? `<p><strong>${c.description}</strong></p>` : '', c.script].join('') : '';
			}
			case 'topic2': {
				const d = await once(`t2-${h.chapter.id}`, () => fetchTopic2Contents(h.chapter.id));
				return d.contents.find((x) => x.id === h.id)?.content ?? '';
			}
			case 'topic3': {
				const d = await once(`t3-${h.chapter.id}`, () => fetchTopic3Contents(h.chapter.id));
				const items = d.contents.flatMap((x) => ('contents' in x ? x.contents : [x]));
				return items.find((x) => x.id === h.id)?.content ?? '';
			}
			case 'book_content': {
				if (!h.chapter) return '';
				const d = await once(`b-${h.chapter.id}`, () => fetchChapterContents(h.chapter!.id));
				return d.contents.find((x) => x.id === h.id)?.content ?? '';
			}
			default:
				return safeSnippet(h.snippet);
		}
	}

	let openKeys = $state(new Set<string>());
	let full = $state<Record<string, { html?: string; failed?: boolean }>>({});
	async function fetchFull(h: SearchHit, key: string) {
		full[key] = {};
		try {
			full[key] = { html: await loadFull(h) };
		} catch {
			full[key] = { failed: true };
		}
	}
	function toggleOpen(h: SearchHit) {
		const key = hitKey(h);
		const next = new Set(openKeys);
		if (next.has(key)) next.delete(key);
		else {
			next.add(key);
			if (!full[key]?.html) fetchFull(h, key);
		}
		openKeys = next;
	}

	const marked = (h: SearchHit, html: string) => markWords(q, include, h.snippet).reduce((acc, w) => highlightHtml(acc, w), html);

	async function copyHit(h: SearchHit, key: string) {
		const text = [cardTitle(h), cardMeta(h), plainText(full[key]?.html ?? '').trim()].filter(Boolean).join('\n\n');
		try {
			await navigator.clipboard.writeText(text);
			ui.toast('Teks disalin', 'success');
		} catch {
			ui.toast('Gagal menyalin teks', 'error');
		}
	}
	let speakingKey = $state<string | null>(null);
	function speakHit(key: string) {
		if (speakingKey === key) {
			stopSpeech();
			speakingKey = null;
			return;
		}
		speak(plainText(full[key]?.html ?? ''), {
			onstart: () => (speakingKey = key),
			onend: () => speakingKey === key && (speakingKey = null),
			onerror: (error) => {
				if (speakingKey === key) speakingKey = null;
				ui.toast(error === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error');
			}
		});
	}
	$effect(() => () => stopSpeech());
</script>

{#snippet chipInput(list: 'include' | 'exclude', label: string, words: string[])}
	{@const draft = list === 'include' ? incDraft : excDraft}
	<div>
		<label class="mb-2 block font-semibold text-black dark:text-white" for="chip-{list}">{label}</label>
		<form
			class="flex items-center gap-2"
			onsubmit={(e) => {
				e.preventDefault();
				addChip(list);
			}}
		>
			{#if list === 'include'}
				<input id="chip-{list}" bind:value={incDraft} placeholder="Masukan kata kunci" enterkeyhint="done" autocomplete="off" class={wordInput} />
			{:else}
				<input id="chip-{list}" bind:value={excDraft} placeholder="Masukan kata kunci" enterkeyhint="done" autocomplete="off" class={wordInput} />
			{/if}
			<button
				type="submit"
				aria-label="{label}: tambahkan"
				disabled={!draft.trim() || words.length >= MAX_CHIPS}
				class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-black transition-colors hover:bg-primary/90 disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700"
			>
				<IconPlus class="h-5 w-5" aria-hidden="true" />
			</button>
		</form>
		{#if words.length}
			<ul class="mt-2 flex flex-wrap gap-2" aria-label={label}>
				{#each words as w (w)}
					<li>
						<button
							onclick={() => removeChip(list, w)}
							aria-label="Hapus {w}"
							class="flex min-h-11 items-center gap-1 rounded-full py-1.5 pr-2.5 pl-3 {list === 'include'
								? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-800/50'
								: 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-800/50'}"
						>
							{w}<IconClose class="h-4 w-4" aria-hidden="true" />
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/snippet}

<!-- One result. `missing`: the words a near miss lacks. -->
{#snippet card(h: SearchHit, missing: string[] = [])}
		{@const key = hitKey(h)}
		{@const title = cardTitle(h)}
		{@const meta = cardMeta(h)}
		{@const audio = hitAudio(h)}
		{@const playing = playingKey === key}
		{@const open = openKeys.has(key)}
		{@const f = full[key]}
		{@const ink = open ? 'text-black' : 'text-black dark:text-white'}
		{@const sub = open ? 'text-black/80' : 'text-gray-600 dark:text-gray-400'}
		<li class="overflow-hidden rounded-xl text-lg {open ? 'bg-[#c09637] dark:bg-yellow-600' : 'border border-gray-200 bg-white dark:border-transparent dark:bg-gray-800'}">
			{#snippet head()}
				{#if title}<h3 class="font-bold {ink}">{title}</h3>{/if}
				{#if meta}<p class="mt-1 text-base {sub}">{meta}</p>{/if}
				{#if h.type === 'audio2' && h.title}<p class="mt-1 {open ? 'text-black' : 'text-black dark:text-gray-300'}">[{h.title}]</p>{/if}
				{#if !open}
					{#if missing.length}<p class="mt-1 text-base text-gray-600 dark:text-gray-400">Tanpa kata: {missing.join(', ')}</p>{/if}
					<p class="mt-1 line-clamp-3 {title ? 'text-black dark:text-gray-300' : 'font-bold text-black dark:text-white'}">{@html safeSnippet(h.snippet)}</p>
				{/if}
			{/snippet}
			<button type="button" onclick={() => toggleOpen(h)} aria-expanded={open} class="block w-full px-4 pt-4 pb-1 text-left {open ? '' : 'hover:bg-gray-50 dark:hover:bg-gray-700/70'}">
				{@render head()}
			</button>

			{#if open}
				<div class="mx-4 mt-2 rounded-lg bg-white p-4 dark:bg-gray-800">
					{#if f?.html != null}
						{#if f.html}
							<div class="audio2-content leading-[1.55] text-black dark:text-white">{@html marked(h, f.html)}</div>
						{:else}
							<p class="text-gray-600 dark:text-gray-300">{@html safeSnippet(h.snippet)}</p>
						{/if}
						<div class="mt-3 flex items-center gap-4 border-t border-gray-200 pt-1 dark:border-gray-600">
							<button type="button" onclick={() => copyHit(h, key)} class="flex min-h-11 items-center gap-1 text-base text-gray-700 hover:font-bold dark:text-gray-300"><IconCopy class="h-4 w-4" />Salin</button>
							<button type="button" onclick={() => speakHit(key)} class="flex min-h-11 items-center gap-1 text-base hover:font-bold {speakingKey === key ? 'text-gold-ink dark:text-yellow-400' : 'text-gray-700 dark:text-gray-300'}">
								{#if speakingKey === key}<IconStop class="h-4 w-4" />Stop{:else}<IconVoice class="h-4 w-4" />Voice{/if}
							</button>
						</div>
					{:else if f?.failed}
						<div class="text-center" role="alert">
							<p class="text-sm text-gray-600 dark:text-gray-300">Gagal memuat teks lengkap.</p>
							<button type="button" onclick={() => fetchFull(h, key)} class="mt-2 min-h-11 rounded-full bg-primary px-5 font-medium text-black hover:bg-primary/90">Coba lagi</button>
						</div>
					{:else}
						<div class="flex justify-center py-4"><IconSpinner class="h-6 w-6 text-primary dark:text-yellow-500" /></div>
					{/if}
				</div>
			{/if}

			<div class="flex items-center gap-1 px-2 pb-2 {open ? 'pt-2' : ''}">
				<button type="button" onclick={() => shareHit(h)} aria-label="Bagikan {title ?? 'hasil'}" class="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-base {open ? 'text-black hover:bg-black/10' : 'text-gray-700 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10'}">
					<IconShare class="h-4 w-4" />Bagikan
				</button>
				<span class="flex-1"></span>
				{#if audio}
					<button type="button" onclick={() => togglePlay(h)} aria-label={playing ? 'Jeda audio' : 'Putar audio'} class="rounded-full p-2.5 hover:bg-black/10 dark:hover:bg-white/10">
						{#if playing}<IconPause class="h-6 w-6 {open ? 'text-black' : 'text-primary dark:text-yellow-400'}" />{:else}<IconPlay class="h-6 w-6 {open ? 'text-black' : 'text-primary dark:text-yellow-400'}" />{/if}
					</button>
				{/if}
				<a href={hitHref(h, q)} aria-label="Buka {title ?? 'hasil'}" class="rounded-full p-2.5 hover:bg-black/10 dark:hover:bg-white/10">
					<IconArrow class="h-6 w-6 {open ? 'text-black' : 'text-black dark:text-white'}" />
				</a>
			</div>
		</li>
{/snippet}

{#snippet ignoredNote()}
	{#if ignored.length}
		<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Tidak ikut dicari karena terlalu umum atau pendek: {ignored.join(', ')}</p>
	{/if}
{/snippet}

<div class="border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900">
	<div class="flex flex-wrap items-center gap-2">
		<div role="group" aria-label="Cari di" class="flex gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
			{#each inChoices as c (c.value)}
				<button
					aria-pressed={inMode === c.value}
					onclick={() => (inMode = c.value)}
					class="min-h-11 min-w-11 rounded-lg px-3 text-sm font-medium transition-colors {inMode === c.value ? 'bg-white text-black shadow-sm dark:bg-gray-700 dark:text-white' : 'text-secondary hover:text-black dark:text-gray-400 dark:hover:text-white'}"
				>
					{c.label}
				</button>
			{/each}
		</div>
		<button
			onclick={() => (wordsOpen = !wordsOpen)}
			aria-expanded={wordsOpen}
			class="flex min-h-11 items-center gap-1 rounded-full bg-primary px-4 font-bold text-black transition-colors hover:bg-primary/90"
		>
			Kata kunci{#if include.length + exclude.length}&nbsp;({include.length + exclude.length}){/if}<IconTune class="ml-1 h-4 w-4" aria-hidden="true" />
		</button>
		<label class="ml-auto flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
			Urutkan
			<select bind:value={sort} class="min-h-11 rounded-md border border-gray-300 bg-white py-0 pr-8 pl-3 text-black focus:border-primary focus:ring-2 focus:ring-primary dark:border-gray-600 dark:bg-gray-800 dark:text-white">
				{#each sorts as s (s.value)}<option value={s.value}>{s.label}</option>{/each}
			</select>
		</label>
	</div>
	{#if wordsOpen}
		<div class="mt-4 grid gap-4 pb-1">
			{@render chipInput('exclude', 'Sembunyikan kata kunci', exclude)}
			{@render chipInput('include', 'Tambahkan kata kunci', include)}
		</div>
		{#if chipError}<p class="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">{chipError}</p>{/if}
	{/if}
</div>

<!-- Screen readers hear only this status line, not the whole result list. -->
<p class="sr-only" aria-live="polite">{status}</p>

<div aria-busy={loading} data-search-results>
	{#if !canSearch}
		{#if exclude.length && !include.length && !q.trim()}
			<div class="px-6 py-12 text-center">
				<p class="font-medium text-black dark:text-white">Isi kata yang dicari</p>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Sembunyikan kata hanya menyaring hasil. Ketik kata yang dicari, atau tambah kata.</p>
			</div>
		{:else if q.trim()}
			<div class="px-6 py-12 text-center">
				<p class="font-medium text-black dark:text-white">Kata terlalu pendek</p>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{kind === 'audio' ? 'Ketik kata minimal 3 huruf, atau angka.' : 'Pencarian butuh kata minimal 3 huruf.'}</p>
			</div>
		{:else}
			<p class="px-6 py-12 text-center text-gray-500 dark:text-gray-400">{emptyHint}</p>
		{/if}
	{:else if invalid}
		<div class="px-6 py-12 text-center" role="alert">
			<p class="font-medium text-black dark:text-white">Pencarian tidak bisa diproses</p>
			<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{invalid}</p>
		</div>
	{:else if error}
		<LoadError title="Pencarian gagal" hint={error} onretry={() => load(1)} />
	{:else if loading && !items.length}
		<div class="flex justify-center py-12"><IconSpinner class="h-8 w-8 text-primary dark:text-yellow-500" /></div>
	{:else if searched && !items.length}
		<div class="px-6 py-12 text-center">
			<p class="font-medium text-black dark:text-white">
				{partial.length ? 'Tidak ada hasil yang memuat semua kata' : `Tidak ada hasil${q.trim() ? ` untuk "${q.trim()}"` : ''}`}
			</p>
			<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
				Coba kata lain atau ubah filter{inMode !== 'all' ? ', atau cari di Semua' : ''}{include.length + exclude.length ? ', atau kurangi kata tambahan' : ''}.
			</p>
			{@render ignoredNote()}
		</div>
	{:else if items.length}
		<p class="px-4 pt-3 pb-1 text-base text-gray-500 dark:text-gray-400">
			{total.toLocaleString('id-ID')} hasil{#if loading}<IconSpinner class="ml-2 inline h-4 w-4 align-[-2px]" />{/if}
		</p>
		{#if ignored.length}<div class="px-4">{@render ignoredNote()}</div>{/if}
		<ul class="space-y-4 px-4 pt-2">
			{#each items as h (hitKey(h))}{@render card(h)}{/each}
		</ul>
		{#if moreError}
			<div class="px-4 py-4 text-center" role="alert">
				<p class="text-sm text-gray-600 dark:text-gray-300">Gagal memuat hasil berikutnya. {moreError}</p>
				<button onclick={() => load(page + 1)} class="mt-2 min-h-11 rounded-full bg-primary px-5 font-medium text-black hover:bg-primary/90">Coba lagi</button>
			</div>
		{:else if items.length < total}
			<div class="px-4 pt-4 pb-6">
				<button onclick={() => load(page + 1)} disabled={loading} class="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-black font-medium text-black hover:bg-gray-50 disabled:opacity-60 dark:border-white dark:text-white dark:hover:bg-gray-800">
					{#if loading}<IconSpinner class="h-4 w-4" />{/if}Muat Lebih Banyak
				</button>
			</div>
		{/if}
	{/if}
	{#if canSearch && !invalid && !error && searched && partial.length}
		<section class="pb-6" aria-labelledby="partial-title">
			<h2 id="partial-title" class="px-4 pt-6 text-lg font-bold text-black dark:text-white">Cocok sebagian</h2>
			<p class="px-4 pb-1 text-base text-gray-500 dark:text-gray-400">Hasil ini hanya memuat sebagian kata yang dicari.</p>
			<ul class="space-y-4 px-4 pt-2">
				{#each partial as h (hitKey(h))}{@render card(h, h.missing)}{/each}
			</ul>
		</section>
	{/if}
</div>
