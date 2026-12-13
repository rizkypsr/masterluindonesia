<script lang="ts">
	// Port of the Nuxt pages/topics/index.vue: the Ensiklopedia topics.
	import { onMount } from 'svelte';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import Seo from '#lib/components/Seo.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import TopicInfo from '#lib/components/topics/TopicInfo.svelte';
	import { fetchTopics, type Topic } from '#lib/api/topics.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import { shareLink } from '#lib/stores/ui.svelte.js';
	import IconShare from '~icons/mdi/share-variant';
	import IconChevron from '~icons/mdi/chevron-right';
	import IconFolder from '~icons/mdi/folder-outline';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	let topics = $state<Topic[] | null>(data.topics);
	let error = $state('');

	async function load() {
		error = '';
		// The list from the build stays on screen while the fresh one loads (and if loading fails).
		const shown = !!topics?.length;
		if (!shown) topics = null;
		try {
			topics = await fetchTopics();
		} catch (e) {
			console.error('Failed to load topics', e);
			if (!shown) error = audio2ErrorHint(e);
		}
	}
	onMount(load);
</script>

<Seo title="Ensiklopedia" path="/topics" description="Ensiklopedia Xin Ling Fa Men (XLFM): tanya jawab Master Lu Jun Hong, dikelompokkan per topik seperti penafsiran mimpi, sebab akibat, penyakit, dan Xiao Fang Zi." />

<div class="flex h-full flex-col bg-white dark:bg-gray-900">
	<PageHeader title="Ensiklopedia" back={() => goBack('/')}>
		{#snippet actions()}
			<TopicInfo />
			<button aria-label="Bagikan" onclick={() => shareLink('Ensiklopedia', location.href, 'Ensiklopedia')} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
		{/snippet}
	</PageHeader>

	<div class="flex-1 overflow-y-auto">
		{#if error}
			<LoadError title="Gagal memuat Ensiklopedia" hint={error} onretry={load} />
		{:else if !topics}
			<div class="space-y-2 p-4" aria-hidden="true">
				{#each { length: 8 } as _, i (i)}
					<div class="h-12 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700"></div>
				{/each}
			</div>
		{:else if topics.length === 0}
			<div class="px-6 py-12 text-center">
				<IconFolder class="mx-auto mb-2 h-12 w-12 text-gray-400" />
				<p class="text-gray-500 dark:text-gray-400">Belum ada topik</p>
			</div>
		{:else}
			<ul class="divide-y divide-gray-200 dark:divide-gray-800">
				{#each topics as t (t.id)}
					<li>
						<a href="/topics/{t.id}?title={encodeURIComponent(t.title)}" class="flex min-h-14 items-center gap-3 px-4 py-3 text-xl text-black hover:bg-gray-50 active:bg-gray-100 dark:text-white dark:hover:bg-gray-800">
							<span class="flex-1">{t.title}</span>
							<IconChevron class="h-5 w-5 shrink-0 text-gray-400" />
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
