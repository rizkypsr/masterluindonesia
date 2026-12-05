<script lang="ts">
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import EpisodeView from '#lib/components/audio2/EpisodeView.svelte';
	import { audio2JsonLd, audio2SeoDescription, audio2SeoTitle } from '#lib/seo.js';
	import type { PageProps } from './$types';
	import type { Audio2Detail } from '#lib/types/audio2.js';
	import IconShare from '~icons/mdi/share-variant';
	import IconPlus from '~icons/mdi/magnify-plus-outline';
	import IconMinus from '~icons/mdi/magnify-minus-outline';
	import IconUp from '~icons/mdi/arrow-up';

	let { data }: PageProps = $props();

	const episodeId = $derived(page.params.id ?? '');
	// The player loads the episode itself when the page load failed (or on "Coba lagi"); use that too.
	let loaded = $state<Audio2Detail | null>(null);
	const detail = $derived(data.detail ?? (loaded && String(loaded.episode.id) === episodeId ? loaded : null));

	// Deep link: ?t=seconds&segment=id&only=1. Read in the browser only (prerendered pages have no query).
	const query = $derived(browser ? page.url.searchParams : new URLSearchParams());
	const optionalNumber = (v: string | null) => {
		if (v === null || v === '') return null;
		const n = Number(v);
		return Number.isFinite(n) ? n : null;
	};
	const segmentParam = $derived(optionalNumber(query.get('segment')));
	const tParam = $derived(optionalNumber(query.get('t')));
	const onlySegment = $derived(query.get('only') === '1');
	// Remount on a new episode, segment or single-segment mode (e.g. the Detail button).
	const viewKey = $derived(`${episodeId}-${segmentParam ?? ''}-${onlySegment ? 1 : ''}`);

	let episodeView = $state<{ share: () => void } | null>(null);

	const pageTitle = $derived.by(() => {
		if (!detail) return 'Audio';
		const year = detail.episode.year;
		return year ? `${detail.category.title} ${year}` : detail.category.title;
	});

	let fontSize = $state(18);
	let scrollEl = $state<HTMLElement | null>(null);

	// Back to where we came from inside the app, else to the Audio menu (direct link / new tab).
	const goBack = () => appBack('/audio');

	const fab = 'flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/5 dark:bg-gray-700 dark:ring-white/10';
</script>

{#if detail}
	<Seo
		title={audio2SeoTitle(detail)}
		description={audio2SeoDescription(detail)}
		path="/audio2/{detail.episode.id}"
		type="article"
		brand={false}
		jsonLd={audio2JsonLd(detail)}
	/>
{:else}
	<Seo title="Audio" path="/audio2/{episodeId}" />
{/if}

<div class="flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
	<PageHeader title={pageTitle} back={goBack}>
		{#snippet actions()}
			<button aria-label="Bagikan" onclick={() => episodeView?.share()} class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
		{/snippet}
	</PageHeader>

	<div bind:this={scrollEl} class="flex-1 overflow-y-auto p-4 pb-56">
		{#key viewKey}
			<EpisodeView
				bind:this={episodeView}
				{episodeId}
				initial={detail}
				onloaded={(d) => (loaded = d)}
				segmentId={segmentParam}
				startAt={tParam}
				{onlySegment}
				{fontSize}
			>
				{#snippet abovePlayer()}
					<div class="absolute right-3 bottom-full mb-3 flex flex-col gap-2">
						<button aria-label="Perbesar teks" class={fab} onclick={() => (fontSize = Math.min(fontSize + 2, 26))}>
							<IconPlus class="h-6 w-6 text-black dark:text-white" />
						</button>
						<button aria-label="Perkecil teks" class={fab} onclick={() => (fontSize = Math.max(fontSize - 2, 12))}>
							<IconMinus class="h-6 w-6 text-black dark:text-white" />
						</button>
						<button aria-label="Ke atas" class={fab} onclick={() => scrollEl?.scrollTo({ top: 0, behavior: 'smooth' })}>
							<IconUp class="h-6 w-6 text-black dark:text-white" />
						</button>
					</div>
				{/snippet}
			</EpisodeView>
		{/key}
	</div>
</div>
