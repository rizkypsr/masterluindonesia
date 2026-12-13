<script lang="ts">
	// Port of the Nuxt pages/topics/[id].vue: the categories of one Ensiklopedia topic and their
	// sub-categories (each opens /topics/detail). Filter by title, share a category (?categoryId=
	// scrolls to it), zoom FAB.
	import { onMount, tick, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { goBack, replaceUrl } from '#lib/stores/nav.svelte.js';
	import { shareLink } from '#lib/stores/ui.svelte.js';
	import Seo from '#lib/components/Seo.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import TopicInfo from '#lib/components/topics/TopicInfo.svelte';
	import { fetchTopicCategories, type TopicCategory } from '#lib/api/topics.js';
	import TopicSearchBar from '#lib/components/topics/TopicSearchBar.svelte';
	import TopicSearchResults from '#lib/components/topics/TopicSearchResults.svelte';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import IconShare from '~icons/mdi/share-variant';
	import IconChevron from '~icons/mdi/chevron-right';
	import IconFolder from '~icons/mdi/folder-outline';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const id = $derived(page.params.id ?? '');
	// The topic list's title (prerendered); `?title=` only for a topic the build did not know. The query
	// string is read in the browser only: a prerendered page has none.
	const title = $derived(data.title || (browser ? page.url.searchParams.get('title') : '') || 'Ensiklopedia');

	// svelte-ignore state_referenced_locally
	let categories = $state<TopicCategory[] | null>(data.categories);
	let error = $state('');
	let query = $state('');
	let searched = $state('');
	// After hydration (the prerendered HTML has no search): a search kept in the URL.
	onMount(() => {
		const q = page.url.searchParams.get('q') ?? '';
		if (q) query = searched = q;
	});

	// Keep the search in the URL, so coming back from a result shows the results again.
	$effect(() => {
		const q = searched;
		untrack(() => {
			const url = new URL(page.url.href);
			if (q) url.searchParams.set('q', q);
			else url.searchParams.delete('q');
			if (url.search !== page.url.search) replaceUrl(url);
		});
	});
	let fontSize = $state(18);
	let fabOpen = $state(false);
	let scroller = $state<HTMLElement | null>(null);
	let loadId = 0;

	const filtered = $derived.by(() => {
		const list = categories ?? [];
		const q = query.trim().toLowerCase();
		if (!q) return list;
		return list
			.map((c) => (c.title.toLowerCase().includes(q) ? c : { ...c, sub_category: c.sub_category.filter((s) => s.title.toLowerCase().includes(q)) }))
			.filter((c) => c.sub_category.length > 0 || c.title.toLowerCase().includes(q));
	});

	async function load(topicId: string) {
		const req = ++loadId;
		error = '';
		// The page's load already has them (prerendered, or fetched on navigation).
		const preloaded = data.categories && data.id === topicId ? data.categories : null;
		if (!preloaded) categories = null;
		try {
			const list = preloaded ?? (await fetchTopicCategories(topicId));
			if (req !== loadId) return;
			categories = list;
			const target = page.url.searchParams.get('categoryId');
			if (target) {
				await tick();
				document.getElementById(`category-${target}`)?.scrollIntoView({ block: 'start' });
			}
		} catch (e) {
			console.error('Failed to load topic categories', e);
			if (req === loadId) error = audio2ErrorHint(e);
		}
	}

	$effect(() => {
		const topicId = id;
		untrack(() => load(topicId));
	});

	function shareCategory(c: TopicCategory) {
		const url = new URL(location.pathname, location.origin);
		url.searchParams.set('title', title);
		url.searchParams.set('categoryId', String(c.id));
		shareLink(`${title} - ${c.title}`, url.toString(), `${title} - ${c.title}`);
	}

	const subHref = (subId: number, subTitle: string) => `/topics/detail?subId=${subId}&title=${encodeURIComponent(subTitle)}`;
</script>

<Seo title="{title} - Ensiklopedia XLFM" path="/topics/{id}" description="{title} menurut Xin Ling Fa Men (XLFM): tanya jawab Master Lu Jun Hong dalam Ensiklopedia Master Lu Indonesia." />

<div class="relative flex h-full flex-col bg-white dark:bg-gray-900">
	<PageHeader {title} back={() => goBack('/topics')}>
		{#snippet actions()}
			<TopicInfo />
		{/snippet}
	</PageHeader>

	<div class="shrink-0 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
		<TopicSearchBar bind:query bind:searched placeholder="Cari di topik ini" />
	</div>

	<div bind:this={scroller} class="flex-1 overflow-y-auto pb-24" style:font-size="{fontSize}px">
		{#if searched}
			<TopicSearchResults type="topic1" topic={id} q={searched} />
		{:else if error}
			<LoadError title="Gagal memuat topik" hint={error} onretry={() => load(id)} />
		{:else if !categories}
			<div class="space-y-4 p-4" aria-hidden="true">
				{#each { length: 4 } as _, i (i)}
					<div class="space-y-2">
						<div class="h-6 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
						<div class="h-11 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"></div>
						<div class="h-11 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"></div>
					</div>
				{/each}
			</div>
		{:else if categories.length === 0}
			<div class="px-6 py-12 text-center">
				<IconFolder class="mx-auto mb-2 h-12 w-12 text-gray-400" />
				<p class="text-gray-500 dark:text-gray-400">Data tidak tersedia</p>
			</div>
		{:else if filtered.length === 0}
			<div class="px-6 py-12 text-center">
				<p class="font-medium text-black dark:text-white">Tidak ada judul yang cocok dengan "{query.trim()}"</p>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Tekan Cari untuk mencari di isi.</p>
			</div>
		{:else}
			{#each filtered as c (c.id)}
				<section id="category-{c.id}" class="scroll-mt-2 border-b border-gray-200 dark:border-gray-800" aria-labelledby="category-title-{c.id}">
					<div class="flex items-center gap-2 py-1 pr-2 pl-4">
						<h2 id="category-title-{c.id}" class="flex-1 py-2 font-semibold text-black dark:text-white">{c.title}</h2>
						<button aria-label="Bagikan {c.title}" onclick={() => shareCategory(c)} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
							<IconShare class="h-5 w-5 text-gray-600 dark:text-gray-300" />
						</button>
					</div>
					{#if c.sub_category.length}
						<ul class="pb-2">
							{#each c.sub_category as s (s.id)}
								<li>
									<a href={subHref(s.id, s.title)} class="flex min-h-12 items-center gap-3 py-2.5 pr-4 pl-8 text-black hover:bg-gray-50 active:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800">
										<span class="flex-1">{s.title}</span>
										<IconChevron class="h-5 w-5 shrink-0 text-gray-400" />
									</a>
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			{/each}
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
