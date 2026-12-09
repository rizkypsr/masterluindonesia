<script lang="ts">
	// Content search inside one Ensiklopedia / Topik 2 / Topik 3 topic (Rust /v2/search/topics):
	// result cards with the matching passage, "Muat lagi" paging, and clear empty / error states.
	// A result opens the answer (Topik 1 / 3, ?itemId=) or the page (Topik 2, ?page=), highlighting `q`.
	import { untrack } from 'svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import { searchTopics, tooShortQuery, type TopicSearchItem, type TopicSearchType } from '#lib/api/topics.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import IconChevron from '~icons/mdi/chevron-right';
	import IconSpinner from '~icons/svg-spinners/ring-resize';

	let { type, topic, q }: { type: TopicSearchType; topic: string; q: string } = $props();

	let items = $state<TopicSearchItem[]>([]);
	let total = $state(0);
	let page = $state(1);
	let loading = $state(false);
	let error = $state('');
	let moreError = $state('');
	let req = 0;

	const short = $derived(tooShortQuery(q));

	async function load(p: number) {
		const id = ++req;
		loading = true;
		if (p === 1) {
			error = '';
			items = [];
			total = 0;
		}
		moreError = '';
		try {
			const res = await searchTopics({ type, q, topic, page: p });
			if (id !== req) return;
			items = p === 1 ? res.items : [...items, ...res.items];
			total = res.total;
			page = p;
		} catch (e) {
			console.error('Topic search failed', e);
			if (id !== req) return;
			if (p === 1) error = audio2ErrorHint(e);
			else moreError = audio2ErrorHint(e);
		} finally {
			if (id === req) loading = false;
		}
	}

	$effect(() => {
		void q;
		void topic;
		untrack(() => (short ? (req++, (items = []), (loading = false)) : load(1)));
	});

	// Server snippets are escaped text with <mark>; keep only those tags.
	const safe = (html: string) => html.replace(/<(?!\/?mark>)/g, '&lt;').replace(/<mark>/g, '<mark class="rounded bg-yellow-200 px-0.5 text-black">');

	const enc = encodeURIComponent;
	function href(it: TopicSearchItem) {
		if (it.type === 'topic1') return `/topics/detail?subId=${it.category.id}&title=${enc(it.category.title)}&itemId=${it.id}&q=${enc(q)}`;
		if (it.type === 'topic2') return `/topics2/content/${it.chapter.id}?title=${enc(it.chapter.title)}${it.page ? `&page=${it.page}` : ''}&q=${enc(q)}`;
		return `/topics3/content/${it.chapter.id}?title=${enc(it.chapter.title)}&itemId=${it.id}&q=${enc(q)}`;
	}
	function where(it: TopicSearchItem) {
		if (it.type === 'topic1') return [it.parent_category?.title, it.category.title].filter(Boolean).join(' › ');
		return it.type === 'topic2' && it.page ? `${it.chapter.title} · Hal. ${it.page}` : it.chapter.title;
	}
</script>

<div aria-live="polite">
	{#if short}
		<div class="px-6 py-12 text-center">
			<p class="font-medium text-black dark:text-white">Kata terlalu pendek</p>
			<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Pencarian isi butuh kata minimal 3 huruf.</p>
		</div>
	{:else if error}
		<LoadError title="Pencarian gagal" hint={error} onretry={() => load(1)} />
	{:else if loading && !items.length}
		<div class="flex justify-center py-12"><IconSpinner class="h-8 w-8 text-primary dark:text-yellow-500" /></div>
	{:else if !items.length}
		<div class="px-6 py-12 text-center">
			<p class="font-medium text-black dark:text-white">Tidak ada hasil untuk "{q}"</p>
			<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Coba kata lain yang lebih umum, atau periksa ejaannya.</p>
		</div>
	{:else}
		<p class="px-4 pt-3 pb-1 text-sm text-gray-500 dark:text-gray-400">{total} hasil untuk "{q}"</p>
		<ul class="divide-y divide-gray-200 dark:divide-gray-800">
			{#each items as it (`${it.type}-${it.id}`)}
				<li>
					<a href={href(it)} class="flex gap-3 px-4 py-3 hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-gray-800">
						<span class="min-w-0 flex-1">
							<span class="block text-sm font-medium text-[#8f6d1e] dark:text-yellow-400">{where(it)}</span>
							{#if it.type === 'topic1'}<span class="block font-semibold text-black dark:text-white">{it.title}</span>{/if}
							<span class="mt-1 line-clamp-4 text-[15px] leading-relaxed text-gray-700 dark:text-gray-300">{@html safe(it.snippet)}</span>
						</span>
						<IconChevron class="mt-1 h-5 w-5 shrink-0 text-gray-400" />
					</a>
				</li>
			{/each}
		</ul>
		{#if moreError}
			<div class="px-4 py-4 text-center" role="alert">
				<p class="text-sm text-gray-600 dark:text-gray-300">Gagal memuat hasil berikutnya. {moreError}</p>
				<button onclick={() => load(page + 1)} class="mt-2 min-h-11 rounded-full bg-primary px-5 font-medium text-black">Coba lagi</button>
			</div>
		{:else if items.length < total}
			<div class="flex justify-center px-4 py-4">
				<button onclick={() => load(page + 1)} disabled={loading} class="flex min-h-11 items-center gap-2 rounded-full px-5 font-medium text-[#8f6d1e] ring-1 ring-[#8f6d1e] disabled:opacity-60 dark:text-yellow-400 dark:ring-yellow-400">
					{#if loading}<IconSpinner class="h-4 w-4" />{/if}Muat lagi
				</button>
			</div>
		{/if}
	{/if}
</div>
