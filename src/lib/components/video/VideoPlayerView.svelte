<script lang="ts">
	// Same design and URLs as the Nuxt app: /video/play/[id] (variant "main") takes a group id, like
	// the old app, so shared links keep working (GET /api/video/by-group/{id}); /video/play/sub/[id]
	// (variant "clip") takes a video id (GET /api/video/{id}).
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { page } from '$app/state';
	import { browser } from '$app/env';
	import Seo from '#lib/components/Seo.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import YouTubePlayer from './YouTubePlayer.svelte';
	import { fetchVideo, fetchVideoByGroup } from '#lib/api/video.js';
	import { ApiError } from '#lib/api/client.js';
	import { speak as speakText } from '#lib/utils/speech.js';
	import { clip } from '#lib/seo.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { bookmarks } from '#lib/stores/bookmark.svelte.js';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { saveVideoHistory } from '#lib/api/history.js';
	import { onMount } from 'svelte';
	import type { VideoDetail, VideoRelatedChapter } from '#lib/types/video.js';
	import IconBack from '~icons/mdi/arrow-left';
	import IconStarOutline from '~icons/mdi/star-outline';
	import IconStar from '~icons/mdi/star';
	import IconShare from '~icons/mdi/share-variant-outline';
	import IconUp from '~icons/mdi/chevron-up';
	import IconDown from '~icons/mdi/chevron-down';
	import IconRight from '~icons/mdi/chevron-right';
	import IconCopy from '~icons/mdi/content-copy';
	import IconVoice from '~icons/mdi/account-voice';
	import IconBook from '~icons/mdi/book-open-variant';
	import IconDoc from '~icons/mdi/file-document-outline';
	import IconDocs from '~icons/mdi/file-document-multiple-outline';

	/** Group id for the main page, video id for a clip. */
	let { videoId, variant }: { videoId: string; variant: 'main' | 'clip' } = $props();

	let detail = $state<VideoDetail | null>(null);
	let error = $state<string | null>(null);
	let notFound = $state(false);
	let contentEl = $state<HTMLElement | null>(null);
	let player = $state<{ seek: (s: number) => void } | null>(null);

	let fontSize = $state(16);
	let fabOpen = $state(false);
	let showSubtitle = $state(false);
	let showRelated = $state(false);
	let subtitleSearch = $state('');

	const pageTitle = $derived((browser && page.url.searchParams.get('title')) || 'Video');
	const startAt = $derived.by(() => {
		const t = Number(browser ? page.url.searchParams.get('t') : null);
		return Number.isFinite(t) && t > 0 ? t : 0;
	});

	async function load(id: string) {
		detail = null;
		error = null;
		notFound = false;
		subtitleSearch = '';
		limit = PAGE;
		try {
			const d = await (variant === 'main' ? fetchVideoByGroup(id) : fetchVideo(id));
			if (id === videoId) detail = d;
		} catch (e) {
			console.error('Failed to load video', e);
			if (id !== videoId) return;
			notFound = e instanceof ApiError && e.status === 404;
			error = notFound ? 'Video tidak ditemukan' : 'Gagal memuat video';
		}
	}
	$effect(() => {
		load(videoId);
	});

	// Subtitles: up to ~3,700 lines, so the box renders a growing slice as it scrolls.
	const PAGE = 150;
	let limit = $state(PAGE);
	const filtered = $derived.by(() => {
		const subs = detail?.subtitles ?? [];
		const q = subtitleSearch.trim().toLowerCase();
		return q ? subs.filter((s) => s.text.toLowerCase().includes(q)) : subs;
	});
	const shown = $derived(filtered.slice(0, limit));

	function sentinel(node: HTMLElement) {
		const box = node.parentElement;
		let frame = 0;
		const check = () => {
			frame = 0;
			if (!box) return;
			const r = node.getBoundingClientRect();
			const v = box.getBoundingClientRect();
			if (r.top < v.bottom + 400 && r.bottom > v.top - 400) limit += PAGE;
		};
		const onScroll = () => {
			frame ||= requestAnimationFrame(check);
		};
		box?.addEventListener('scroll', onScroll, { passive: true });
		frame = requestAnimationFrame(check);
		return {
			destroy() {
				cancelAnimationFrame(frame);
				box?.removeEventListener('scroll', onScroll);
			}
		};
	}

	const formatTimestamp = (seconds: number) => {
		const h = Math.floor(seconds / 3600);
		const m = Math.floor((seconds % 3600) / 60);
		const s = Math.floor(seconds % 60);
		const p = (n: number) => String(n).padStart(2, '0');
		return `${p(h)}:${p(m)}:${p(s)}`;
	};

	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			ui.toast('Berhasil disalin', 'success');
		} catch {
			ui.toast('Gagal menyalin', 'error');
		}
	}

	function speak(text: string) {
		speakText(text, {
			onerror: (err) => ui.toast(err === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error')
		});
	}

	function share() {
		if (!detail) return;
		const title = detail.video.title || pageTitle;
		const url = `${location.origin}${location.pathname}?title=${encodeURIComponent(title)}`;
		if (navigator.share) navigator.share({ title, text: title, url }).catch(() => {});
		else copy(`${title}\n${url}`);
	}

	// Bookmark + history, as the old pages saved them: the main page links its group
	// (video_category_id), a clip its own video id.
	const linkIds = () =>
		variant === 'main'
			? { videoId: null, video_category_id: Number(videoId) }
			: { videoId: detail?.video.id ?? Number(videoId), video_category_id: null };
	const bookmarkTitle = $derived(detail?.video.title ?? '');
	const isBookmarked = $derived(!!detail && bookmarks.isBookmarked(1, bookmarkTitle));
	const bookmark = () => {
		if (detail) bookmarks.open({ type: 1, title: bookmarkTitle, videoLink: { ...linkIds(), lang: 'ID' } });
	};

	onMount(() => {
		auth.ensureSession();
		bookmarks.fetchByType(1);
	});
	let historyFor = '';
	$effect(() => {
		if (!detail || historyFor === videoId) return;
		historyFor = videoId;
		const ids = linkIds();
		saveVideoHistory(bookmarkTitle, ids.videoId, ids.video_category_id, 'CN');
	});

	const chapterUrl = (c: VideoRelatedChapter) => {
		const t = encodeURIComponent(c.chapter_title ?? '');
		if (c.type === 'book') return `/book/${c.chapter_id}?chapter=${t}`;
		if (c.type === 'topic2') return `/topics2/content/${c.chapter_id}?chapter=${t}`;
		return `/topics3/content/${c.chapter_id}?title=${t}`;
	};
	const chapterIcon = { book: IconBook, topic2: IconDoc, topic3: IconDocs } as const;

	// Clip carousel (one clip per slide, dots below), like Nuxt UI's UCarousel.
	let slide = $state<Record<number, number>>({});
	function onSlideScroll(groupId: number, e: Event) {
		const el = e.currentTarget as HTMLElement;
		slide[groupId] = Math.round(el.scrollLeft / el.clientWidth);
	}
	function goSlide(track: HTMLElement | null, i: number) {
		track?.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
	}
	const thumb = (c: { youtube_id: string | null }) => (c.youtube_id ? `https://i.ytimg.com/vi/${c.youtube_id}/mqdefault.jpg` : null);

	const goBack = () => appBack('/');
</script>

{#if detail}
	<Seo
		title={detail.video.title || pageTitle}
		description={clip(detail.video.synopsis || `Video ${detail.video.title ?? ''} Master Lu${detail.subtitles.length ? ' dengan subtitle bahasa Indonesia' : ''}.`, 158)}
		path={page.url.pathname}
		type="article"
		image={detail.video.thumbnail ?? undefined}
	/>
{:else}
	<Seo title={pageTitle} path={page.url.pathname} />
{/if}

<div class="flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
	<!-- Header -->
	<div class="flex shrink-0 items-center gap-3 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
		<button aria-label="Kembali" onclick={goBack} class="flex cursor-pointer items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
		<h1 class="line-clamp-1 flex-1 text-lg font-semibold text-black dark:text-white">{pageTitle}</h1>
	</div>

	<!-- Content -->
	<div bind:this={contentEl} class="flex-1 overflow-y-auto pb-8">
		{#if error}
			<div class="p-4 text-center">
				<p class="text-red-600 dark:text-red-400">{error}</p>
				{#if !notFound}
					<button onclick={() => load(videoId)} class="mt-3 rounded-lg bg-primary px-4 py-2 font-medium text-black">Coba lagi</button>
				{/if}
			</div>
		{:else if !detail}
			<div class="space-y-4 p-4">
				<div class="aspect-video animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700"></div>
				<div class="h-6 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
				<div class="h-40 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
			</div>
		{:else}
			<!-- YouTube Player -->
			{#if detail.video.youtube_id}
				{#key detail.video.id}
					<YouTubePlayer bind:this={player} youtubeId={detail.video.youtube_id} start={startAt} />
				{/key}
			{:else}
				<div class="flex aspect-video items-center justify-center bg-black">
					<p class="text-gray-300">Video belum tersedia</p>
				</div>
			{/if}

			<!-- Video Info -->
			<div class="bg-white px-4 py-4 dark:bg-gray-800">
				<div class="flex items-start justify-between">
					<h2 class="flex-1 font-semibold text-black dark:text-white" style="font-size: {fontSize}px">{detail.video.title}</h2>
					<div class="flex shrink-0 items-center gap-3">
						<button aria-label="Bookmark" class="p-2" onclick={bookmark}>
							{#if isBookmarked}
								<IconStar class="h-6 w-6 text-yellow-500" />
							{:else}
								<IconStarOutline class="h-6 w-6 text-gray-600 dark:text-gray-400" />
							{/if}
						</button>
						<button aria-label="Bagikan" class="p-2" onclick={share}>
							<IconShare class="h-6 w-6 text-gray-600 dark:text-gray-400" />
						</button>
					</div>
				</div>
			</div>

			<!-- Related Chapters -->
			{#if variant === 'main' && detail.related_chapters.length}
				<div class="mt-2 bg-white dark:bg-gray-800">
					<button onclick={() => (showRelated = !showRelated)} class="flex w-full items-center justify-between px-4 py-3">
						<span class="font-semibold text-black dark:text-white">TEKS</span>
						{#if showRelated}<IconUp class="h-6 w-6 text-gray-600 dark:text-gray-400" />{:else}<IconDown class="h-6 w-6 text-gray-600 dark:text-gray-400" />{/if}
					</button>
					{#if showRelated}
						<div class="space-y-2 px-4 pb-4">
							{#each detail.related_chapters as ch (`${ch.type}-${ch.chapter_id}`)}
								{@const Icon = chapterIcon[ch.type]}
								<a href={chapterUrl(ch)} class="flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-gray-50 dark:hover:bg-gray-700">
									<Icon class="mt-0.5 h-6 w-6 shrink-0 text-primary dark:text-yellow-400" />
									<div class="min-w-0 flex-1">
										<p class="line-clamp-2 font-medium text-black dark:text-white">{ch.chapter_title}</p>
										<p class="mt-1 text-sm text-gray-600 dark:text-gray-400">{ch.parent_title}</p>
									</div>
									<IconRight class="mt-1 h-5 w-5 shrink-0 text-gray-400 dark:text-gray-500" />
								</a>
							{/each}
						</div>
					{/if}
				</div>
			{/if}

			<!-- Subtitle -->
			{#if detail.subtitles.length}
				<div class="mt-2 bg-white dark:bg-gray-800">
					<button onclick={() => (showSubtitle = !showSubtitle)} class="flex w-full items-center justify-between px-4 py-3">
						<span class="font-semibold text-black dark:text-white">SUBTITLE</span>
						{#if showSubtitle}<IconUp class="h-6 w-6 text-gray-600 dark:text-gray-400" />{:else}<IconDown class="h-6 w-6 text-gray-600 dark:text-gray-400" />{/if}
					</button>
					{#if showSubtitle}
						<div class="px-4 pb-4">
							<div class="mb-4">
								<input
									bind:value={subtitleSearch}
									oninput={() => (limit = PAGE)}
									type="text"
									placeholder="Masukan kata kunci"
									class="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-black placeholder-gray-400 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-500"
								/>
							</div>
							<div class="max-h-80 overflow-y-auto {variant === 'main' ? 'space-y-6' : 'space-y-4'}">
								{#each shown as sub, i (i)}
									<div style="font-size: {fontSize}px">
										<div class="mb-2 flex items-center {variant === 'main' ? 'text-black dark:text-white' : ''}">
											<div class="flex-1"></div>
											<button
												onclick={() => player?.seek(sub.timestamp)}
												class="cursor-pointer hover:text-primary dark:hover:text-yellow-400 {variant === 'clip' ? 'text-black dark:text-gray-400' : ''}"
											>
												{formatTimestamp(sub.timestamp)}
											</button>
											<div class="flex flex-1 justify-end gap-2">
												<button aria-label="Salin" onclick={() => copy(sub.text)} class="p-1">
													<IconCopy class="h-5 w-5 text-black {variant === 'main' ? 'dark:text-white' : 'dark:text-gray-500'}" />
												</button>
												<button aria-label="Dengarkan" onclick={() => speak(sub.text)} class="p-1">
													<IconVoice class="h-5 w-5 text-black {variant === 'main' ? 'dark:text-white' : 'dark:text-gray-500'}" />
												</button>
											</div>
										</div>
										<p class="whitespace-pre-line text-black dark:text-white {variant === 'main' ? 'text-center' : ''}">{@html sub.content}</p>
									</div>
								{/each}
								{#if shown.length < filtered.length}
									<div use:sentinel class="h-4"></div>
								{/if}
							</div>
						</div>
					{/if}
				</div>
			{/if}

			<!-- Sub Videos by Group -->
			{#if variant === 'main' && detail.clip_groups.some((g) => g.clips.length)}
				<div class="mt-2 space-y-4">
					{#each detail.clip_groups.filter((g) => g.clips.length) as group (group.id)}
						{@const current = slide[group.id] ?? 0}
						<div class="bg-white pt-4 dark:bg-gray-800 {group.clips.length > 1 ? 'pb-2' : 'pb-4'}">
							<h3 class="mb-3 px-4 font-semibold text-black dark:text-white">{group.name}</h3>
							<div class="px-4">
								<div
									class="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto"
									onscroll={(e) => onSlideScroll(group.id, e)}
									id="clips-{group.id}"
								>
									{#each group.clips as item (item.id)}
										<a
											href="/video/play/sub/{item.id}?title={encodeURIComponent(item.title ?? '')}"
											class="flex w-full shrink-0 basis-full snap-start items-center gap-4 pr-4"
										>
											{#if thumb(item)}
												<img src={thumb(item)} alt={item.title} loading="lazy" decoding="async" width="144" height="96" class="h-24 w-36 shrink-0 rounded-lg bg-gray-200 object-cover dark:bg-gray-700" />
											{:else}
												<div class="h-24 w-36 shrink-0 rounded-lg bg-gray-200 dark:bg-gray-700"></div>
											{/if}
											<p class="line-clamp-3 text-sm font-semibold text-black dark:text-white">{item.title}</p>
										</a>
									{/each}
								</div>
								{#if group.clips.length > 1}
									<div class="mt-2 flex flex-wrap items-center justify-center gap-3">
										{#each group.clips as item, i (item.id)}
											<button
												aria-label="Klip {i + 1}"
												onclick={() => goSlide(document.getElementById(`clips-${group.id}`), i)}
												class="size-3 cursor-pointer rounded-full transition-colors {i === current ? 'bg-gray-900 dark:bg-white' : 'bg-secondary'}"
											></button>
										{/each}
									</div>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		{/if}
	</div>

	<div class="fixed right-0 bottom-0 left-0 mx-auto max-w-md">
		<FabZoom
			bind:isOpen={fabOpen}
			class="absolute right-0 bottom-full z-10"
			onzoomin={() => (fontSize = Math.min(fontSize + 2, 28))}
			onzoomout={() => (fontSize = Math.max(fontSize - 2, 12))}
			onscrolltop={() => contentEl?.scrollTo({ top: 0, behavior: 'smooth' })}
		/>
	</div>
</div>

<style>
	.scrollbar-hide::-webkit-scrollbar {
		display: none;
	}
	.scrollbar-hide {
		scrollbar-width: none;
	}
</style>
