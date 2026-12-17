<script lang="ts">
	// Port of the Nuxt pages/topics/detail.vue: the answers of one Ensiklopedia sub-category. Each card
	// opens the transcript (copy, read aloud) and plays its source audio from the answer's timestamp in
	// the global player. Autoplay moves on to the next answer when this one's part of the audio ends.
	// Prerendered per sub-category (see +page.ts): the answers come from the load, their text is in the
	// HTML (collapsed cards keep it hidden="until-found"), the title comes from the build's meta file.
	import { onDestroy, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { shareLink, ui } from '#lib/stores/ui.svelte.js';
	import { bookmarks } from '#lib/stores/bookmark.svelte.js';
	import { player } from '#lib/stores/player.svelte.js';
	import Seo from '#lib/components/Seo.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import TopicInfo from '#lib/components/topics/TopicInfo.svelte';
	import ExpandCard from '#lib/components/topics/ExpandCard.svelte';
	import { fetchTopicContents, type TopicContent } from '#lib/api/topics.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import { markWords, processHtmlForDisplay } from '#lib/utils/bookHtml.js';
	import { copyText, formatWaText, htmlToText } from '#lib/utils/copy.js';
	import { speak, stopSpeech } from '#lib/utils/speech.js';
	import IconStar from '~icons/mdi/star';
	import IconStarOutline from '~icons/mdi/star-outline';
	import IconShare from '~icons/mdi/share-variant';
	import IconSearch from '~icons/mdi/magnify';
	import IconClose from '~icons/mdi/close';
	import IconPlay from '~icons/mdi/play-circle';
	import IconPause from '~icons/mdi/pause-circle';
	import IconCopy from '~icons/mdi/content-copy';
	import IconVoice from '~icons/mdi/account-voice';
	import IconStop from '~icons/mdi/stop';
	import IconFile from '~icons/mdi/file-document-outline';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const browser = typeof window !== 'undefined';

	const subId = $derived(page.params.subId ?? '');
	// The query string is read in the browser only: the prerendered page has none (and SvelteKit
	// refuses to read it while prerendering).
	const param = (name: string) => (browser ? (page.url.searchParams.get(name) ?? '') : '');
	const title = $derived(data.meta?.title || param('title') || 'Ensiklopedia');
	/** From a search result: the words to highlight. */
	const highlight = $derived(param('q'));
	const description = $derived(
		data.meta
			? `${title}: tanya jawab Master Lu Jun Hong tentang ${data.meta.topicTitle} (${data.meta.categoryTitle}) dalam Ensiklopedia XLFM, lengkap dengan audio dan transkrip.`
			: `${title} menurut Xin Ling Fa Men (XLFM): tanya jawab Master Lu Jun Hong dalam Ensiklopedia, lengkap dengan audio dan transkrip.`
	);
	// No such sub-category (deleted, or a wrong link): keep the page out of search results.
	const missing = $derived(!data.meta && !data.items?.length);

	// svelte-ignore state_referenced_locally
	let items = $state<TopicContent[] | null>(data.items);
	let error = $state('');
	let query = $state('');
	let expanded = $state(new Set<number>());
	let fontSize = $state(18);
	let fabOpen = $state(false);
	let autoplay = $state(false);
	let speakingId = $state<number | null>(null);
	/** The answer whose audio the player was started from on this page. */
	let playingId = $state<number | null>(null);
	let scroller = $state<HTMLElement | null>(null);
	let loadId = 0;

	const isBookmarked = $derived(bookmarks.isBookmarked(4, title));

	const filtered = $derived.by(() => {
		const list = items ?? [];
		const q = query.trim().toLowerCase();
		if (!q) return list;
		return list.filter((i) => i.title.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q) || htmlToText(i.script ?? '').toLowerCase().includes(q));
	});

	async function load(id: string) {
		const req = ++loadId;
		error = '';
		if (!(data.items && data.subId === id)) items = null;
		expanded = new Set();
		bookmarks.fetchByType(4);
		if (!id) {
			error = 'Tautan ini tidak lengkap. Buka lagi dari daftar Ensiklopedia.';
			return;
		}
		try {
			// The page's load already has them (prerendered, or fetched on navigation).
			const list = data.items && data.subId === id ? data.items : await fetchTopicContents(id);
			if (req !== loadId) return;
			items = list;
			// From a search result: open that answer and scroll to it.
			const itemId = Number(param('itemId'));
			if (itemId && list.some((i) => i.id === itemId)) {
				expanded = new Set([itemId]);
				await tick();
				document.querySelector(`[data-item-id="${itemId}"]`)?.scrollIntoView({ block: 'start' });
			}
		} catch (e) {
			console.error('Failed to load topic contents', e);
			if (req === loadId) error = audio2ErrorHint(e);
		}
	}

	$effect(() => {
		const id = subId;
		untrack(() => load(id));
	});

	function toggle(id: number) {
		const next = new Set(expanded);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		expanded = next;
	}

	// ---------- audio ----------
	const here = () => `${location.pathname}${location.search}`;
	const ownsPlayer = $derived(browser && player.episode?.href === `${page.url.pathname}${page.url.search}`);
	const activeId = $derived(ownsPlayer ? playingId : null);

	/** Where this answer's part of the audio ends: the next answer in the same audio, else the file's end. */
	function endOf(item: TopicContent) {
		const start = item.timestamp ?? 0;
		let end = Infinity;
		for (const o of items ?? []) {
			const t = o.timestamp ?? 0;
			if (o.audio_id === item.audio_id && t > start && t < end) end = t;
		}
		return end;
	}

	function play(item: TopicContent) {
		if (!item.audio?.url) return;
		if (activeId === item.id) {
			player.toggle();
			return;
		}
		player.setEpisode({
			id: -item.audio.id,
			title: item.audio.title || item.title,
			url: item.audio.url,
			category: title,
			apiDuration: 0,
			segments: [],
			href: here()
		});
		playingId = item.id;
		player.seek(item.timestamp ?? 0);
	}

	function playNext(from: TopicContent) {
		const list = filtered;
		const i = list.findIndex((x) => x.id === from.id);
		const next = list.slice(i + 1).find((x) => x.audio?.url);
		if (next) play(next);
		else player.el?.pause();
	}

	// Autoplay: move on when the playhead passes this answer's end (or the file ends).
	$effect(() => {
		if (!autoplay || activeId == null) return;
		const t = player.currentTime;
		const playing = player.isPlaying;
		untrack(() => {
			const item = items?.find((x) => x.id === activeId);
			if (!item) return;
			const end = endOf(item);
			const fileEnded = !playing && player.total > 0 && t >= player.total - 0.5;
			if ((playing && t >= end) || fileEnded) playNext(item);
		});
	});

	// ---------- text ----------
	function copy(item: TopicContent) {
		const desc = item.description_wa ? formatWaText(item.description_wa) : htmlToText(item.description ?? '');
		const script = item.script_wa ? formatWaText(item.script_wa) : htmlToText(item.script ?? '');
		copyText([item.title, desc, script].filter(Boolean).join('\n\n'));
	}

	function toggleSpeech(item: TopicContent) {
		if (speakingId === item.id) {
			stopSpeech();
			speakingId = null;
			return;
		}
		stopSpeech();
		const text = item.script_wa ? formatWaText(item.script_wa).replace(/\*/g, '') : htmlToText(item.script ?? '');
		if (!text) return;
		speakingId = item.id;
		speak(text, {
			onend: () => speakingId === item.id && (speakingId = null),
			onerror: (err) => {
				speakingId = null;
				ui.toast(err === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error');
			}
		});
	}
	onDestroy(stopSpeech);

	function addBookmark() {
		const id = Number(subId);
		if (!id) return;
		bookmarks.open({ type: 4, title, topic1Link: { subId: id, title } });
	}
</script>

<Seo {title} path="/topics/detail/{subId}" {description} noindex={missing} />

<div class="relative flex h-full flex-col bg-gray-50 dark:bg-gray-900">
	<PageHeader {title} back={() => goBack('/topics')}>
		{#snippet actions()}
			<TopicInfo />
			<button aria-label={isBookmarked ? 'Sudah di bookmark' : 'Bookmark'} onclick={addBookmark} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				{#if isBookmarked}<IconStar class="h-6 w-6 text-yellow-500" />{:else}<IconStarOutline class="h-6 w-6 text-black dark:text-white" />{/if}
			</button>
			<button aria-label="Bagikan" onclick={() => shareLink(title, location.href, title)} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
		{/snippet}
	</PageHeader>

	<div class="shrink-0 space-y-2 bg-white px-4 py-3 dark:bg-gray-900">
		<label class="flex min-h-11 items-center justify-between gap-3">
			<span class="text-black dark:text-gray-200">
				Autoplay
				<span class="block text-xs text-gray-500 dark:text-gray-400">Lanjut ke jawaban berikutnya saat satu jawaban selesai</span>
			</span>
			<input type="checkbox" role="switch" bind:checked={autoplay} class="peer sr-only" />
			<span aria-hidden="true" class="relative h-7 w-12 shrink-0 rounded-full bg-gray-300 transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/60 dark:bg-gray-600 dark:peer-checked:bg-yellow-500 after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"></span>
		</label>
		<label class="flex min-h-11 items-center gap-2 rounded-full bg-gray-100 px-4 dark:bg-gray-800">
			<IconSearch class="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
			<input
				bind:value={query}
				type="search"
				placeholder="Cari di jawaban ini"
				aria-label="Cari di jawaban ini"
				class="h-11 min-w-0 flex-1 bg-transparent text-black placeholder:text-gray-500 focus:outline-none dark:text-white [&::-webkit-search-cancel-button]:hidden"
			/>
			{#if query}
				<button aria-label="Hapus pencarian" onclick={() => (query = '')} class="-mr-2 flex h-11 w-11 items-center justify-center">
					<IconClose class="h-5 w-5 text-gray-500" />
				</button>
			{/if}
		</label>
	</div>

	<div bind:this={scroller} class="flex-1 overflow-y-auto px-4 pt-2 pb-28">
		{#if error}
			<LoadError title="Gagal memuat jawaban" hint={error} onretry={subId ? () => load(subId) : undefined} />
		{:else if !items}
			<div class="space-y-3" aria-hidden="true">
				{#each { length: 4 } as _, i (i)}
					<div class="h-24 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800"></div>
				{/each}
			</div>
		{:else if items.length === 0}
			<div class="px-6 py-12 text-center">
				<IconFile class="mx-auto mb-2 h-12 w-12 text-gray-400" />
				<p class="text-gray-500 dark:text-gray-400">Belum ada jawaban di topik ini</p>
			</div>
		{:else if filtered.length === 0}
			<div class="px-6 py-12 text-center">
				<p class="font-medium text-black dark:text-white">Tidak ada hasil untuk "{query.trim()}"</p>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Coba kata lain yang lebih umum, atau periksa ejaannya.</p>
			</div>
		{:else}
			<div class="space-y-3">
				{#each filtered as item (item.id)}
					{@const open = expanded.has(item.id)}
					<ExpandCard itemId={item.id} expanded={open} ontoggle={() => toggle(item.id)} {fontSize}>
						{#snippet summary()}
							<span class="block font-bold">{item.title}</span>
							{#if item.description}
								<span class="mt-1 block {open ? 'text-black' : 'text-gray-600 dark:text-gray-300'}">{item.description}</span>
							{/if}
						{/snippet}
						{#snippet trailing()}
							{#if item.audio?.url}
								{@const active = activeId === item.id && player.isPlaying}
								<button
									aria-label={active ? `Jeda audio ${item.title}` : `Putar audio ${item.title}`}
									onclick={() => play(item)}
									class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
								>
									{#if active}<IconPause class="h-7 w-7 {open ? 'text-black' : 'text-[#8f6d1e] dark:text-yellow-400'}" />{:else}<IconPlay class="h-7 w-7 {open ? 'text-black' : 'text-[#8f6d1e] dark:text-yellow-400'}" />{/if}
								</button>
							{/if}
						{/snippet}
						<div class="topic-script">{@html markWords(processHtmlForDisplay(item.script ?? ''), highlight)}</div>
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
