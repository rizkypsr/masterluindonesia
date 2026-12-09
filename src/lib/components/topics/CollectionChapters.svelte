<script lang="ts">
	// Port of the Nuxt pages/topics2/[id].vue and topics3/[id].vue: the chapter tree of one topic.
	// Filter by title, share a top-level chapter (?categoryId= scrolls to it), zoom FAB.
	import { tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goBack, replaceUrl } from '#lib/stores/nav.svelte.js';
	import { shareLink } from '#lib/stores/ui.svelte.js';
	import Seo from '#lib/components/Seo.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import ChapterTree from './ChapterTree.svelte';
	import { collectionLabel, fetchCollectionChapters, type CollectionChapter, type TopicCollection } from '#lib/api/topics.js';
	import TopicSearchBar from '#lib/components/topics/TopicSearchBar.svelte';
	import TopicSearchResults from '#lib/components/topics/TopicSearchResults.svelte';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import IconFolder from '~icons/mdi/folder-outline';

	let { collection }: { collection: TopicCollection } = $props();

	const id = $derived(page.params.id ?? '');
	const title = $derived(page.url.searchParams.get('title') || collectionLabel[collection]);

	let chapters = $state<CollectionChapter[] | null>(null);
	let error = $state('');
	let query = $state('');
	const initialQ = page.url.searchParams.get('q') ?? '';
	let searched = $state(initialQ);
	if (initialQ) query = initialQ;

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

	function filterTree(nodes: CollectionChapter[], q: string): CollectionChapter[] {
		const out: CollectionChapter[] = [];
		for (const n of nodes) {
			if (n.title.toLowerCase().includes(q)) {
				out.push(n);
				continue;
			}
			const kids = filterTree(n.children ?? [], q);
			if (kids.length) out.push({ ...n, children: kids });
		}
		return out;
	}
	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return q ? filterTree(chapters ?? [], q) : (chapters ?? []);
	});

	async function load(topicId: string) {
		const req = ++loadId;
		error = '';
		chapters = null;
		try {
			const data = await fetchCollectionChapters(collection, topicId);
			if (req !== loadId) return;
			chapters = data;
			const target = page.url.searchParams.get('categoryId');
			if (target) {
				await tick();
				document.getElementById(`chapter-${target}`)?.scrollIntoView({ block: 'start' });
			}
		} catch (e) {
			console.error('Failed to load chapters', e);
			if (req === loadId) error = audio2ErrorHint(e);
		}
	}

	$effect(() => {
		const topicId = id;
		untrack(() => load(topicId));
	});

	function share(node: CollectionChapter) {
		const url = new URL(location.pathname, location.origin);
		url.searchParams.set('title', title);
		url.searchParams.set('categoryId', String(node.id));
		shareLink(`${title} - ${node.title}`, url.toString(), `${title} - ${node.title}`);
	}

	const leafHref = (leaf: CollectionChapter) => `/${collection}/content/${leaf.id}?title=${encodeURIComponent(leaf.title)}`;
</script>

<Seo {title} path="/{collection}/{id}" description="{title}: {collectionLabel[collection]} ajaran Master Lu Jun Hong." />

<div class="relative flex h-full flex-col bg-white dark:bg-gray-900">
	<PageHeader {title} back={() => goBack(`/${collection}`)} />

	<div class="shrink-0 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
		<TopicSearchBar bind:query bind:searched placeholder="Cari di topik ini" />
	</div>

	<div bind:this={scroller} class="flex-1 overflow-y-auto pb-24" style:font-size="{fontSize}px">
		{#if searched}
			<TopicSearchResults type={collection === 'topics2' ? 'topic2' : 'topic3'} topic={id} q={searched} />
		{:else if error}
			<LoadError title="Gagal memuat daftar bab" hint={error} onretry={() => load(id)} />
		{:else if !chapters}
			<div class="space-y-2 p-4" aria-hidden="true">
				{#each { length: 8 } as _, i (i)}
					<div class="h-11 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"></div>
				{/each}
			</div>
		{:else if chapters.length === 0}
			<div class="px-6 py-12 text-center">
				<IconFolder class="mx-auto mb-2 h-12 w-12 text-gray-400" />
				<p class="text-gray-500 dark:text-gray-400">Data tidak tersedia</p>
			</div>
		{:else if filtered.length === 0}
			<div class="px-6 py-12 text-center">
				<p class="font-medium text-black dark:text-white">Tidak ada bab yang cocok dengan "{query.trim()}"</p>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Tekan Cari untuk mencari di isi.</p>
			</div>
		{:else}
			{#each filtered as node (node.id)}
				<ChapterTree {node} href={leafHref} query={query.trim()} onshare={share} />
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
