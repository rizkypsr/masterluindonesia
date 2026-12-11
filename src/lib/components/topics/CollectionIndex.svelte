<script lang="ts">
	// Port of the Nuxt pages/topics2/index.vue and topics3/index.vue: the groups of a collection with
	// their topics; a topic opens its chapter tree.
	import { onMount } from 'svelte';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { shareLink } from '#lib/stores/ui.svelte.js';
	import Seo from '#lib/components/Seo.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import { fetchCollection, type CollectionGroup, type TopicCollection } from '#lib/api/topics.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import IconShare from '~icons/mdi/share-variant';
	import IconChevron from '~icons/mdi/chevron-right';
	import IconFolder from '~icons/mdi/folder-outline';

	let { collection, title, description }: { collection: TopicCollection; title: string; description: string } = $props();

	let groups = $state<CollectionGroup[] | null>(null);
	let error = $state('');

	async function load() {
		error = '';
		groups = null;
		try {
			groups = await fetchCollection(collection);
		} catch (e) {
			console.error('Failed to load collection', e);
			error = audio2ErrorHint(e);
		}
	}
	onMount(load);
</script>

<Seo {title} path="/{collection}" {description} />

<div class="flex h-full flex-col bg-white dark:bg-gray-900">
	<PageHeader {title} back={() => goBack('/')}>
		{#snippet actions()}
			<button aria-label="Bagikan" onclick={() => shareLink(title, location.href, title)} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
		{/snippet}
	</PageHeader>

	<div class="flex-1 overflow-y-auto pb-6">
		{#if error}
			<LoadError title="Gagal memuat {title}" hint={error} onretry={load} />
		{:else if !groups}
			<div class="space-y-2 p-4" aria-hidden="true">
				<div class="h-6 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
				{#each { length: 6 } as _, i (i)}
					<div class="h-11 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"></div>
				{/each}
			</div>
		{:else if groups.every((g) => !g.children?.length)}
			<div class="px-6 py-12 text-center">
				<IconFolder class="mx-auto mb-2 h-12 w-12 text-gray-400" />
				<p class="text-gray-500 dark:text-gray-400">Belum ada topik</p>
			</div>
		{:else}
			{#each groups as g (g.id)}
				{#if g.children?.length}
					<section class="border-b border-gray-200 dark:border-gray-800" aria-labelledby="group-{g.id}">
						<h2 id="group-{g.id}" class="px-4 pt-4 pb-1 text-base font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">{g.title}</h2>
						<ul class="pb-2">
							{#each g.children as t (t.id)}
								<li>
									<a href="/{collection}/{t.id}?title={encodeURIComponent(t.title)}" class="flex min-h-13 items-center gap-3 px-4 py-3 text-xl text-black hover:bg-gray-50 active:bg-gray-100 dark:text-white dark:hover:bg-gray-800">
										<span class="flex-1">{t.title}</span>
										<IconChevron class="h-5 w-5 shrink-0 text-gray-400" />
									</a>
								</li>
							{/each}
						</ul>
					</section>
				{/if}
			{/each}
		{/if}
	</div>
</div>
