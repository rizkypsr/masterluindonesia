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
		hasSearchableWord,
		hitHref,
		hitKind,
		hitTitle,
		hitWhere,
		safeSnippet,
		searchErrorMessage,
		searchV2,
		sortOptions,
		type SearchFacets,
		type SearchFilters,
		type SearchHit,
		type SearchIn,
		type SearchKind,
		type SearchSort
	} from '#lib/api/searchV2.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import IconChevron from '~icons/mdi/chevron-right';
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

	const canSearch = $derived(hasSearchableWord(q) || include.length > 0);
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
				items = [];
				total = 0;
			} else {
				error = failHint(e);
				items = [];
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
				items = [];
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
		if (!hasSearchableWord(draft)) return void (chipError = 'Kata minimal 3 huruf.');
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
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Pencarian butuh kata minimal 3 huruf.</p>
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
			<p class="font-medium text-black dark:text-white">Tidak ada hasil{q.trim() ? ` untuk "${q.trim()}"` : ''}</p>
			<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
				Coba kata lain atau ubah filter{inMode !== 'all' ? ', atau cari di Semua' : ''}{include.length + exclude.length ? ', atau kurangi kata tambahan' : ''}.
			</p>
		</div>
	{:else if items.length}
		<p class="px-4 pt-3 pb-1 text-sm text-gray-500 dark:text-gray-400">
			{total.toLocaleString('id-ID')} hasil{#if loading}<IconSpinner class="ml-2 inline h-4 w-4 align-[-2px]" />{/if}
		</p>
		<ul class="divide-y divide-gray-200 dark:divide-gray-800">
			{#each items as h (`${h.type}-${h.id}-${'category' in h && h.type.startsWith('topic1') ? h.category.id : ''}`)}
				{@const title = hitTitle(h)}
				{@const where = hitWhere(h)}
				<li>
					<a href={hitHref(h, q)} class="flex gap-3 px-4 py-3 hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-gray-800">
						<span class="min-w-0 flex-1">
							<span class="block text-sm font-medium text-[#8f6d1e] dark:text-yellow-400">{hitKind(h)}</span>
							{#if title}<span class="mt-0.5 block font-semibold text-black dark:text-white">{title}</span>{/if}
							{#if where}<span class="block text-sm text-gray-500 dark:text-gray-400">{where}</span>{/if}
							<span class="mt-1 line-clamp-4 text-[15px] leading-relaxed {title ? 'text-gray-700 dark:text-gray-300' : 'font-semibold text-black dark:text-white'}">{@html safeSnippet(h.snippet)}</span>
						</span>
						<IconChevron class="mt-1 h-5 w-5 shrink-0 text-gray-400" />
					</a>
				</li>
			{/each}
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
</div>
