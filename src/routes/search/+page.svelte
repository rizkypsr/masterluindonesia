<script lang="ts">
	// Main search page (client design, Dec 2026): three groups, each with options, each option with its
	// own filters, all on the Rust search v2 API (masterlu_api/docs/SEARCH_V2_API.md). Audio is the
	// default. The whole state lives in the URL (?q, opt, in, inc, exc, sort and the filters), so a
	// search can be shared and survives going back from a result.
	import { untrack } from 'svelte';
	import { replaceState } from '$app/navigation';
	import Seo from '#lib/components/Seo.svelte';
	import SearchPanel from '#lib/components/search/SearchPanel.svelte';
	import MultiSelect, { type MultiOption } from '#lib/components/search/MultiSelect.svelte';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { fetchCollection, fetchTopicCategories, fetchTopics, type TopicCollection } from '#lib/api/topics.js';
	import type { SearchFacets, SearchFilters, SearchIn, SearchKind, SearchSort } from '#lib/api/searchV2.js';
	import { audio2MonthLabel } from '#lib/utils/audio2.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import IconClose from '~icons/mdi/close-circle';
	import IconShare from '~icons/mdi/share-variant';
	import { shareLink } from '#lib/utils/share.js';

	type GroupId = 'tanya' | 'cerita' | 'ceramah';
	interface Opt {
		id: string;
		group: GroupId;
		label: string;
		kind: SearchKind;
		base: SearchFilters;
		/** No content yet: shown disabled. */
		soon?: boolean;
		/** topics2/3 group whose topics fill the "Topik" filter. */
		topics?: { c: TopicCollection; group: number; label: string };
	}

	const groups: { id: GroupId; label: string }[] = [
		{ id: 'tanya', label: 'Tanya Jawab' },
		{ id: 'cerita', label: 'Cerita' },
		{ id: 'ceramah', label: 'Ceramah' }
	];
	const options: Opt[] = [
		{ id: 'audio', group: 'tanya', label: 'Audio', kind: 'audio', base: {} },
		{ id: 'surat', group: 'tanya', label: 'Surat Tanya Jawab', kind: 'topics', base: { type: 'topic3', group: 413 }, topics: { c: 'topics3', group: 413, label: 'Tahun' } },
		{ id: 'pd-tanya', group: 'tanya', label: 'Pertemuan Dharma', kind: 'topics', base: {}, soon: true },
		{ id: 'ensiklopedia', group: 'tanya', label: 'Ensiklopedia', kind: 'topics', base: { type: 'topic1' } },
		{ id: 'kisah', group: 'cerita', label: 'Kisah Kebijaksanaan', kind: 'topics', base: { type: 'topic2', group: 412 }, topics: { c: 'topics2', group: 412, label: 'Topik' } },
		{ id: 'video', group: 'cerita', label: 'Video Kisah Buddhis', kind: 'video', base: { category: 115 } },
		{ id: 'bhff', group: 'ceramah', label: 'BHFF', kind: 'books', base: { category: 345 } },
		{ id: 'pd', group: 'ceramah', label: 'Pertemuan Dharma', kind: 'topics', base: { type: 'topic2', group: 388 }, topics: { c: 'topics2', group: 388, label: 'Tahun' } }
	];
	const AUDIO_CATEGORIES = [
		{ id: 1, title: 'Totem' },
		{ id: 2, title: 'Tanya Jawab' },
		{ id: 3, title: 'Shuohua' }
	];

	// ---------------- State (initialised from the URL) ----------------
	// window.location, not page.url: replaceState (shallow) below does not update page.url, so after
	// going back from a result page.url would miss the chips and filters added since the last navigation.
	const u = new URLSearchParams(location.search);
	const pick = <T extends string>(v: string | null, allowed: readonly T[], d: T): T => (allowed.includes(v as T) ? (v as T) : d);
	const startOpt = options.find((o) => o.id === u.get('opt') && !o.soon) ?? options[0];

	const startQ = (u.get('q') ?? '').slice(0, 200);
	let q = $state(startQ);
	let draft = $state(startQ);
	let optId = $state(startOpt.id);
	let group = $state<GroupId>(startOpt.group);
	let inMode = $state<SearchIn>(pick(u.get('in'), ['all', 'title', 'content'] as const, 'all'));
	let include = $state<string[]>(u.getAll('inc').filter((w) => w.trim() && w.length <= 100).slice(0, 5));
	let exclude = $state<string[]>(u.getAll('exc').filter((w) => w.trim() && w.length <= 100).slice(0, 5));
	let sort = $state<SearchSort>(pick(u.get('sort'), ['relevance', 'oldest', 'newest', 'order'] as const, 'relevance'));
	let cats = $state<number[]>((u.get('cat') ?? '').split(',').map(Number).filter((n) => [1, 2, 3].includes(n)));
	// Ids from the URL: digits only (anything else would only earn a 422).
	const idParam = (k: string) => (/^\d+$/.test(u.get(k) ?? '') ? u.get(k)! : '');
	let year = $state(/^(\d{4}|none)$/.test(u.get('year') ?? '') ? u.get('year')! : '');
	// Only with a year (the API counts months of one year).
	let month = $state(/^([1-9]|1[0-2])$/.test(u.get('month') ?? '') ? u.get('month')! : '');
	const monthOn = $derived(/^\d{4}$/.test(year));
	// Topik / Kategori: none (all), one or several ids, comma-joined like the API takes them.
	const idsParam = (k: string) => (/^\d+(,\d+){0,19}$/.test(u.get(k) ?? '') ? u.get(k)! : '');
	let topic = $state(idsParam('topic'));
	let category = $state(idsParam('category'));
	let section = $state(idParam('section'));
	let book = $state(idParam('book'));

	const opt = $derived(options.find((o) => o.id === optId) ?? options[0]);
	// Options not available yet ("segera") go last in their row.
	const groupOptions = $derived(options.filter((o) => o.group === group).sort((a, b) => Number(!!a.soon) - Number(!!b.soon)));

	function chooseOpt(o: Opt) {
		if (o.soon || o.id === optId) return;
		optId = o.id;
		year = month = topic = category = section = book = '';
		cats = [];
		facets = undefined;
		// "Terlama / Terbaru" is audio only; "Urutan isi" is everything else.
		if ((o.kind === 'audio') !== (sort === 'oldest' || sort === 'newest') && sort !== 'relevance') sort = 'relevance';
	}
	function chooseGroup(g: GroupId) {
		group = g;
		const first = options.find((o) => o.group === g && !o.soon);
		if (first) chooseOpt(first);
	}

	// Endpoint filters for the panel: the option's fixed ones plus what the user picked.
	const filters = $derived.by<SearchFilters>(() => {
		const f: SearchFilters = { ...opt.base };
		if (opt.kind === 'audio') {
			if (cats.length && cats.length < AUDIO_CATEGORIES.length) f.category = [...cats].sort().join(',');
			if (year) f.year = year;
			if (monthOn && month) f.month = month;
		} else if (opt.kind === 'topics') {
			if (topic) f.topic = topic;
			if (opt.id === 'ensiklopedia' && category) f.category = category;
		} else if (opt.kind === 'video') {
			if (section) f.section = section;
		} else if (book) f.book = book;
		return f;
	});

	// ---------------- Filter choices ----------------
	let facets = $state<SearchFacets | undefined>();
	// Keep the last facets while a new search runs (the chips do not flicker away).
	const onfacets = (f: SearchFacets | undefined) => f && (facets = f);

	const collections: Partial<Record<TopicCollection, Promise<Awaited<ReturnType<typeof fetchCollection>>>>> = {};
	let topicChoices = $state<{ id: number; title: string }[]>([]);
	let categoryChoices = $state<MultiOption[]>([]);

	$effect(() => {
		const o = opt;
		untrack(() => (topicChoices = []));
		if (o.topics) {
			const t = o.topics;
			(collections[t.c] ??= fetchCollection(t.c))
				.then((gs) => {
					if (optId !== o.id) return;
					topicChoices = (gs.find((g) => g.id === t.group)?.children ?? []).map((c) => ({ id: c.id, title: c.title }));
				})
				.catch((e) => {
					console.error('Topic list failed', e);
					delete collections[t.c]; // try again next time the option is opened
				});
		} else if (o.id === 'ensiklopedia') {
			fetchTopics()
				.then((ts) => optId === o.id && (topicChoices = ts.map((t) => ({ id: t.id, title: t.title }))))
				.catch((e) => console.error('Topic list failed', e));
		}
	});
	// Categories of every chosen topic (under a topic heading when there are several). Picked
	// categories of a topic that is no longer chosen are dropped.
	$effect(() => {
		const t = topic;
		untrack(() => (categoryChoices = []));
		if (optId !== 'ensiklopedia' || !t) return;
		const ids = t.split(',');
		Promise.all(ids.map((id) => fetchTopicCategories(id)))
			.then((lists) => {
				if (topic !== t) return;
				categoryChoices = lists.flatMap((cs, i) => [
					...(ids.length > 1 ? [{ id: Number(ids[i]), title: topicChoices.find((x) => String(x.id) === ids[i])?.title ?? 'Topik', heading: true }] : []),
					...cs.flatMap((c) => [{ id: c.id, title: c.title }, ...(c.sub_category ?? []).map((s) => ({ id: s.id, title: s.title, sub: true }))])
				]);
				const known = new Set(categoryChoices.filter((c) => !c.heading).map((c) => String(c.id)));
				const kept = category.split(',').filter((c) => known.has(c));
				if (kept.join(',') !== category) category = kept.join(',');
			})
			.catch((e) => console.error('Category list failed', e));
	});

	// Hit counts from the facets: per topic, and per top-level category (sub-categories have none).
	// A choice missing from the facets has no hits.
	const topicOptions = $derived(
		topicChoices.map((t) => ({ ...t, count: facets?.topics ? (facets.topics.find((f) => f.id === t.id)?.count ?? 0) : undefined }))
	);
	const categoryOptions = $derived(
		categoryChoices.map((c) =>
			c.heading || c.sub || !facets?.categories ? c : { ...c, count: facets.categories.find((f) => f.id === c.id)?.count ?? 0 }
		)
	);

	const toggleCat = (id: number) => (cats = cats.includes(id) ? cats.filter((c) => c !== id) : [...cats, id]);
	const catCount = (id: number) => facets?.categories?.find((c) => c.id === id)?.count;

	// ---------------- URL ----------------
	const query = $derived.by(() => {
		const p = new URLSearchParams();
		if (q.trim()) p.set('q', q.trim());
		if (optId !== 'audio') p.set('opt', optId);
		if (inMode !== 'all') p.set('in', inMode);
		include.forEach((w) => p.append('inc', w));
		exclude.forEach((w) => p.append('exc', w));
		if (sort !== 'relevance') p.set('sort', sort);
		if (cats.length) p.set('cat', cats.join(','));
		for (const [k, v] of Object.entries({ year, month: monthOn ? month : '', topic, category, section, book })) if (v) p.set(k, v);
		return p.toString();
	});
	$effect(() => {
		const s = query;
		untrack(() => {
			if (`?${s}` !== location.search && (s || location.search)) replaceState(`/search${s ? `?${s}` : ''}`, {});
		});
	});

	// Typing searches after a pause; Enter searches at once.
	let typing: ReturnType<typeof setTimeout> | undefined;
	function oninput() {
		clearTimeout(typing);
		typing = setTimeout(() => (q = draft), 450);
	}
	function onsubmit(e: SubmitEvent) {
		e.preventDefault();
		clearTimeout(typing);
		q = draft;
		(document.activeElement as HTMLElement | null)?.blur();
	}
	// Share this search: the link carries the words, the option and every filter, so it opens the same results.
	function shareSearch() {
		clearTimeout(typing);
		q = draft;
		const words = q.trim();
		shareLink(`Hasil pencarian "${words}" di ${opt.label} · Master Lu Indonesia`, `${location.origin}/search?${query}`);
	}

	function clearQ() {
		clearTimeout(typing);
		draft = q = '';
		document.getElementById('search-q')?.focus();
	}

	// Same components as the old site's search (masterlu/app/pages/search.vue): yellow chip when chosen,
	// white chip with a grey border otherwise; plain bordered selects like the app's other forms.
	const chipCls = (on: boolean) =>
		`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full whitespace-nowrap border px-4 font-medium transition-colors ${on ? 'border-primary bg-primary text-black dark:border-yellow-500 dark:bg-yellow-500' : 'border-gray-300 bg-white text-black hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700'}`;
	const selectCls =
		'min-h-11 min-w-0 max-w-full rounded-md border border-gray-300 bg-white py-0 pr-8 pl-3 text-black focus:border-primary focus:ring-2 focus:ring-primary dark:border-gray-600 dark:bg-gray-800 dark:text-white';
	const fieldLabel = 'flex min-w-0 items-center gap-2 font-medium text-black dark:text-white';
</script>

<Seo title={q.trim() ? `Cari "${q.trim()}"` : 'Pencarian'} path="/search" noindex />

<div class="flex h-full flex-col bg-white dark:bg-gray-900">
	<PageHeader title="Pencarian" back={() => goBack('/')}>
		{#snippet actions()}
			{#if draft.trim() && !opt.soon}
				<button aria-label="Bagikan hasil pencarian" title="Bagikan hasil pencarian" onclick={shareSearch} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
					<IconShare class="h-6 w-6 text-black dark:text-white" aria-hidden="true" />
				</button>
			{/if}
		{/snippet}
	</PageHeader>

	<div class="min-h-0 flex-1 overflow-y-auto">
		<div class="bg-white px-4 pt-3 pb-2 dark:bg-gray-900">
			<form {onsubmit} role="search" class="flex min-h-12 items-center rounded-md border border-gray-300 bg-white pl-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary dark:border-gray-600 dark:bg-gray-800">
				<label for="search-q" class="sr-only">Kata kunci</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					id="search-q"
					type="search"
					enterkeyhint="search"
					autocomplete="off"
					autofocus={!q}
					bind:value={draft}
					{oninput}
					maxlength="200"
					placeholder="Masukan kata kunci"
					class="min-h-11 min-w-0 flex-1 border-0 bg-transparent px-0 text-lg text-black placeholder:text-gray-500 focus:ring-0 focus:outline-none dark:text-white dark:placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden"
				/>
				{#if draft}
					<button type="button" aria-label="Hapus kata" onclick={clearQ} class="flex h-11 w-11 shrink-0 items-center justify-center text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white">
						<IconClose class="h-5 w-5" aria-hidden="true" />
					</button>
				{/if}
				<button type="submit" class="my-1 mr-1 min-h-11 shrink-0 rounded-md bg-primary px-4 font-medium text-black hover:bg-primary/90">Cari</button>
			</form>
		</div>

		<nav aria-label="Jenis konten" class="border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
			<div role="group" aria-label="Kelompok" class="flex shadow-sm">
				{#each groups as g (g.id)}
					<button
						aria-pressed={group === g.id}
						onclick={() => chooseGroup(g.id)}
						class="relative flex-1 px-2 py-3 text-lg font-medium whitespace-nowrap transition-colors {group === g.id ? 'text-black dark:text-white' : 'text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white'}"
					>
						{g.label}
						{#if group === g.id}<span class="absolute right-4 bottom-0 left-4 h-0.5 rounded-full bg-black dark:bg-white"></span>{/if}
					</button>
				{/each}
			</div>
			<div class="scrollbar-hide flex gap-2 overflow-x-auto px-4 py-2.5">
				{#each groupOptions as o (o.id)}
					<button onclick={() => chooseOpt(o)} disabled={o.soon} aria-pressed={optId === o.id} class="{chipCls(optId === o.id)} disabled:opacity-50">
						{o.label}{#if o.soon}<span class="text-sm font-normal text-gray-500 dark:text-gray-400">(segera)</span>{/if}
					</button>
				{/each}
			</div>

			<!-- Filters of the chosen option -->
			<div class="flex flex-col gap-2 pb-3">
				{#if opt.kind === 'audio'}
					<div class="scrollbar-hide flex gap-2 overflow-x-auto px-4">
					{#each AUDIO_CATEGORIES as c (c.id)}
						{@const on = cats.includes(c.id)}
						{@const n = catCount(c.id)}
						<button onclick={() => toggleCat(c.id)} aria-pressed={on} class={chipCls(on)}>
							{c.title}{#if n != null}<span class="text-sm font-normal">({n.toLocaleString('id-ID')})</span>{/if}
						</button>
					{/each}
					</div>
					<div class="flex flex-wrap gap-x-4 gap-y-2 px-4">
					<label class={fieldLabel}>
						Tahun
						<select bind:value={year} onchange={() => (month = '')} class="{selectCls}">
							<option value="">Semua</option>
							{#if year && !facets?.years?.some((y) => String(y.year ?? 'none') === year)}<option value={year}>{year === 'none' ? 'Tanpa tahun' : year}</option>{/if}
							{#each facets?.years ?? [] as y (y.year ?? 'none')}
								<option value={String(y.year ?? 'none')}>{y.year ?? 'Tanpa tahun'} ({y.count.toLocaleString('id-ID')})</option>
							{/each}
						</select>
					</label>
					{#if monthOn && (month || facets?.months?.length)}
						<label class={fieldLabel}>
							Bulan
							<select bind:value={month} class={selectCls}>
								<option value="">Semua</option>
								{#if month && !facets?.months?.some((m) => String(m.month) === month)}<option value={month}>{audio2MonthLabel(Number(month))}</option>{/if}
								{#each facets?.months ?? [] as m (m.month ?? 'none')}
									{#if m.month != null}<option value={String(m.month)}>{audio2MonthLabel(m.month)} ({m.count.toLocaleString('id-ID')})</option>{/if}
								{/each}
							</select>
						</label>
					{/if}
					</div>
				{:else if opt.kind === 'topics' && !opt.soon}
					<div class="flex px-4"><MultiSelect label={opt.topics?.label ?? 'Topik'} options={topicOptions} bind:value={topic} /></div>
					{#if opt.id === 'ensiklopedia' && topic}
						<div class="flex px-4"><MultiSelect label="Kategori" options={categoryOptions} bind:value={category} /></div>
					{/if}
				{:else if opt.kind === 'video'}
					<div class="scrollbar-hide flex gap-2 overflow-x-auto px-4">
					<button onclick={() => (section = '')} aria-pressed={!section} class={chipCls(!section)}>Semua bagian</button>
					{#each facets?.sections ?? [] as s (s.id ?? 'none')}
						{#if s.id != null}
							<button onclick={() => (section = section === String(s.id) ? '' : String(s.id))} aria-pressed={section === String(s.id)} class={chipCls(section === String(s.id))}>
								{s.title}<span class="text-sm font-normal">({s.count})</span>
							</button>
						{/if}
					{/each}
					</div>
				{:else if opt.kind === 'books'}
					<label class="{fieldLabel} px-4">
						Buku
						<select bind:value={book} class="{selectCls} max-w-[18rem]">
							<option value="">Semua</option>
							{#each facets?.books ?? [] as b (b.id)}<option value={String(b.id)}>{b.title} ({b.count})</option>{/each}
						</select>
					</label>
				{/if}
			</div>
		</nav>

		{#if opt.soon}
			<p class="px-6 py-12 text-center text-gray-500 dark:text-gray-400">Segera hadir.</p>
		{:else}
			{#key opt.id}
				<SearchPanel
					kind={opt.kind}
					{q}
					{filters}
					bind:inMode
					bind:include
					bind:exclude
					bind:sort
					{onfacets}
					emptyHint="Ketik kata yang dicari di {opt.label}. Semua kata harus ada; pakai tanda kutip untuk frasa."
				/>
			{/key}
		{/if}
	</div>
</div>
