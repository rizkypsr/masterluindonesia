<script lang="ts">
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { fetchDetail } from '#lib/api/audio2.js';
	import { ApiError } from '#lib/api/client.js';
	import { speak, stopSpeech } from '#lib/utils/speech.js';
	import { portal } from '#lib/actions.js';
	import { audio2Detail } from '#lib/stores/audio2.svelte.js';
	import { shareLink, ui } from '#lib/stores/ui.svelte.js';
	import type { Audio2Caller, Audio2Detail, Audio2Segment } from '#lib/types/audio2.js';
	import {
		audio2DetailHref,
		audio2FormatDate,
		audio2ShortDuration,
		highlightHtml,
		plainText
	} from '#lib/utils/audio2.js';
	import IconPlay from '~icons/mdi/play';
	import IconPause from '~icons/mdi/pause';
	import IconChevronUp from '~icons/mdi/chevron-up';
	import IconChevronDown from '~icons/mdi/chevron-down';
	import IconViewSeq from '~icons/mdi/view-sequential';
	import IconViewList from '~icons/mdi/view-list';
	import IconPlayCircle from '~icons/mdi/play-circle-outline';
	import IconCopy from '~icons/mdi/content-copy';
	import IconDoc from '~icons/mdi/file-document-outline';
	import IconVoice from '~icons/mdi/account-voice';
	import IconStop from '~icons/mdi/stop';
	import IconMenu from '~icons/mdi/menu';
	import IconClose from '~icons/mdi/close';
	import IconShare from '~icons/mdi/share-variant-outline';
	import IconRewind from '~icons/mdi/rewind';
	import IconForward from '~icons/mdi/fast-forward';
	import IconMinus from '~icons/mdi/minus';

	interface Props {
		episodeId: number | string;
		/** Detail already loaded (prerendered page / route load): rendered right away, no fetch. */
		initial?: Audio2Detail | null;
		/** Segment to scroll to and highlight once loaded. */
		segmentId?: number | null;
		/** Seconds to seek to once loaded (defaults to the segment's timestamp). */
		startAt?: number | null;
		fontSize?: number;
		/** Expanded inside the episode list: the player replaces the bottom nav, the close button collapses it. */
		inline?: boolean;
		categoryTitle?: string;
		/** Start playing as soon as the episode loads (the list opens a row by tapping it). */
		autoplay?: boolean;
		/** Show only `segmentId` (what a segment's "Detail" button opens). */
		onlySegment?: boolean;
		oncollapse?: () => void;
		onloaded?: (detail: Audio2Detail) => void;
		abovePlayer?: Snippet;
	}

	let {
		episodeId,
		initial = null,
		segmentId = null,
		startAt = null,
		fontSize = 18,
		inline = false,
		categoryTitle = '',
		autoplay = false,
		onlySegment = false,
		oncollapse,
		onloaded,
		abovePlayer
	}: Props = $props();

	// svelte-ignore state_referenced_locally
	let detail = $state<Audio2Detail | null>(initial);
	// svelte-ignore state_referenced_locally
	let pending = $state(!initial);
	let loadError = $state('');

	const episodeMeta = $derived.by(() => {
		if (!detail) return '';
		const ep = detail.episode;
		return [audio2FormatDate(ep.aired_on), ep.segment_count ? `${ep.segment_count} segmen` : ''].filter(Boolean).join(' · ');
	});

	const hasTranscript = $derived((detail?.callers ?? []).some((c) => c.segments.length > 0));

	// Segment numbering runs across the whole episode, in API order.
	const allSegments = $derived((detail?.callers ?? []).flatMap((c) => c.segments));
	const numberById = $derived(new Map(allSegments.map((s, i) => [s.id, i + 1])));
	const segmentCode = (seg: Audio2Segment) => [seg.code, seg.timestamp_formatted].filter(Boolean).join(' ');

	// ---------------- View state ----------------
	// The list opens a row with the text folded; the detail page shows it.
	// svelte-ignore state_referenced_locally
	let showText = $state(!inline || segmentId != null);
	let textSearch = $state('');
	let expanded = $state(new Set<number>());
	let focusSegmentId = $state<number | null>(null);

	// Caller groups (Pembuka, Penelepon 1, ...) are dropdowns, folded by default.
	// While a keyword is typed every group with a match is shown.
	let openGroups = $state(new Set<number>());
	const isSearching = $derived(textSearch.trim() !== '');
	const isGroupOpen = (caller: number) => isSearching || openGroups.has(caller);
	function toggleGroup(caller: number) {
		const next = new Set(openGroups);
		if (isSearching) {
			// Folding while searching: stop forcing groups open, keep the others as they were.
			textSearch = '';
			next.delete(caller);
		} else if (next.has(caller)) next.delete(caller);
		else next.add(caller);
		openGroups = next;
	}
	// Per-caller view: a keyword also unfolds the matching segments' text.
	const isSegmentOpen = (id: number) => isSearching || expanded.has(id);
	function toggleSegment(id: number) {
		const next = new Set(expanded);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		expanded = next;
	}
	const toggleViewMode = () => (audio2Detail.viewMode = audio2Detail.viewMode === 'all' ? 'caller' : 'all');

	// Plain text per segment, computed once per load (used by the keyword filter, copy and voice).
	const plainById = $derived(new Map(allSegments.map((s) => [s.id, plainText(s.content)])));

	const visibleCallers = $derived.by<Audio2Caller[]>(() => {
		const callers = detail?.callers ?? [];
		if (!onlySegment || segmentId == null) return callers;
		return callers
			.map((c) => ({ ...c, segments: c.segments.filter((s) => s.id === segmentId) }))
			.filter((c) => c.segments.length > 0);
	});

	const filteredCallers = $derived.by<Audio2Caller[]>(() => {
		const q = textSearch.trim().toLowerCase();
		if (!q) return visibleCallers.filter((c) => c.segments.length > 0);
		return visibleCallers
			.map((c) => ({
				...c,
				segments: c.segments.filter(
					(s) =>
						(s.title_plain ?? '').toLowerCase().includes(q) ||
						(s.code ?? '').toLowerCase().includes(q) ||
						(plainById.get(s.id) ?? '').toLowerCase().includes(q)
				)
			}))
			.filter((c) => c.segments.length > 0);
	});

	// ---------------- Player ----------------
	let audioEl = $state<HTMLAudioElement | null>(null);
	let isPlaying = $state(false);
	let currentTime = $state(0);
	let duration = $state(0);
	// Duration from the API ("01:29:50"), shown before the audio has loaded its metadata.
	const apiDuration = $derived.by(() => {
		const parts = (detail?.episode.duration ?? '').split(':').map(Number);
		return parts.length && parts.every(Number.isFinite) ? parts.reduce((t, n) => t * 60 + n, 0) : 0;
	});
	let isPlayerMinimized = $state(false);
	let pendingSeek: number | null = null;

	// In the list the player takes the bottom nav's place while it is open.
	onMount(() => {
		if (inline) ui.playerCount++;
		return () => {
			if (inline) ui.playerCount--;
			audioEl?.pause();
			window.speechSynthesis?.cancel();
		};
	});

	/** Segment whose timestamp is the latest one at or before the playhead. */
	const activeSegmentId = $derived.by(() => {
		if (!isPlaying && currentTime === 0) return null;
		let active: number | null = null;
		let best = -1;
		for (const s of allSegments) {
			if (s.timestamp <= currentTime + 0.5 && s.timestamp >= best) {
				best = s.timestamp;
				active = s.id;
			}
		}
		return active;
	});

	const segmentHighlightClass = (id: number) => {
		if (focusSegmentId === id) return 'bg-yellow-100 dark:bg-gray-700';
		if (activeSegmentId === id) return 'bg-[#fff3be] dark:bg-gray-700/60';
		return '';
	};

	function ensureSource() {
		if (!audioEl || !detail) return null;
		if (!audioEl.src) audioEl.src = detail.episode.url;
		return audioEl;
	}

	async function play() {
		const el = ensureSource();
		if (!el) return;
		try {
			await el.play();
		} catch (e) {
			// Autoplay may be blocked until the user taps play; the seek still applies.
			console.warn('Audio 2 play blocked', e);
		}
	}

	function togglePlay() {
		const el = ensureSource();
		if (!el) return;
		if (el.paused) play();
		else el.pause();
	}

	function seekTo(seconds: number) {
		const el = ensureSource();
		if (!el) return;
		if (el.readyState >= 1) el.currentTime = seconds;
		else pendingSeek = seconds;
		currentTime = seconds;
		play();
	}

	function skip(delta: number) {
		const el = ensureSource();
		if (!el) return;
		el.currentTime = Math.max(0, Math.min(el.currentTime + delta, duration || el.currentTime + delta));
	}

	function onScrub(e: Event) {
		const el = ensureSource();
		if (el) el.currentTime = Number((e.target as HTMLInputElement).value);
	}

	function onLoadedMetadata() {
		if (!audioEl) return;
		duration = audioEl.duration;
		if (pendingSeek != null) {
			audioEl.currentTime = pendingSeek;
			pendingSeek = null;
		}
	}

	const formatTime = (seconds: number) => {
		if (!Number.isFinite(seconds)) return '00:00';
		const h = Math.floor(seconds / 3600);
		const m = Math.floor((seconds % 3600) / 60);
		const s = Math.floor(seconds % 60);
		const mm = String(m).padStart(2, '0');
		const ss = String(s).padStart(2, '0');
		return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
	};

	// ---------------- Load + deep link ----------------
	let loadSeq = 0;
	async function load(id: number | string) {
		const seq = ++loadSeq;
		audioEl?.pause();
		audioEl?.removeAttribute('src');
		currentTime = 0;
		duration = 0;
		focusSegmentId = null;
		expanded = new Set();
		openGroups = new Set();
		pending = true;
		loadError = '';
		let data: Audio2Detail | null = initial && String(initial.episode.id) === String(id) ? initial : null;
		try {
			data ??= await fetchDetail(String(id));
		} catch (e) {
			if (seq !== loadSeq) return;
			loadError = e instanceof ApiError && e.status === 404 ? 'Episode tidak ditemukan' : 'Gagal memuat episode';
			console.error('Failed to load Audio 2 episode', e);
		}
		if (seq !== loadSeq) return;
		detail = data;
		pending = false;
		if (!data) return;
		onloaded?.(data);
		// The MP3 (often 20+ MB) is attached on the first play/seek, not here: browsers may download all
		// of it even with preload="metadata". Until then the player shows the duration from the API.
		await tick();

		const segment = segmentId != null ? allSegments.find((s) => s.id === segmentId) : undefined;
		const start = startAt ?? segment?.timestamp;
		if (segment) {
			focusSegmentId = segment.id;
			expanded = new Set([segment.id]);
			const group = data.callers.find((c) => c.segments.some((s) => s.id === segment.id));
			if (group) openGroups = new Set([group.caller]);
			await tick();
			document.getElementById(`seg-${segment.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
		if (start != null) seekTo(start);
		else if (autoplay) play();
	}

	// Reload only when the episode changes (untrack: load reads other state).
	$effect(() => {
		const id = episodeId;
		untrack(() => load(id));
	});

	// ---------------- Segment actions ----------------
	async function copySegment(seg: Audio2Segment, callerLabel: string) {
		const parts = [
			detail?.episode.title,
			`${callerLabel} · ${segmentCode(seg)}`,
			seg.title_plain ? `[${seg.title_plain}]` : '',
			(plainById.get(seg.id) ?? '').trim()
		].filter(Boolean);
		try {
			await navigator.clipboard.writeText(parts.join('\n\n'));
			ui.toast('Teks disalin', 'success');
		} catch {
			ui.toast('Gagal menyalin teks', 'error');
		}
	}

	let speakingId = $state<number | null>(null);
	function speakSegment(seg: Audio2Segment) {
		if (speakingId === seg.id) {
			stopSpeech();
			speakingId = null;
			return;
		}
		speak(plainById.get(seg.id) ?? '', {
			onstart: () => (speakingId = seg.id),
			onend: () => speakingId === seg.id && (speakingId = null),
			onerror: (error) => {
				if (speakingId === seg.id) speakingId = null;
				ui.toast(error === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error');
			}
		});
	}

	/** The MP3 failed (gone, offline, unsupported): say so, and drop it so the next tap loads it again. */
	function onAudioError() {
		if (!audioEl?.getAttribute('src') || audioEl.error?.code === MediaError.MEDIA_ERR_ABORTED) return;
		ui.toast('Gagal memutar audio', 'error');
		audioEl.removeAttribute('src');
		audioEl.load();
		isPlaying = false;
	}

	function openSegmentDetail(seg: Audio2Segment) {
		if (!detail) return;
		goto(audio2DetailHref(detail.episode.id, { segmentId: seg.id, timestamp: seg.timestamp, only: true }));
	}

	export function share() {
		if (!detail) return;
		const url = new URL(`${location.origin}/audio2/${detail.episode.id}`);
		const t = Math.floor(currentTime);
		if (t > 0) url.searchParams.set('t', String(t));
		const title = `${detail.category.title} - ${detail.episode.title}`;
		shareLink(title, url.toString(), title);
	}

	const actionBtn = 'flex items-center gap-1 text-base hover:text-gold-ink dark:hover:text-yellow-400';
</script>

{#snippet segmentActions(seg: Audio2Segment, label: string)}
	<div class="mt-3 flex items-center gap-6 border-t border-gray-200 pt-3 dark:border-gray-600">
		<button class="{actionBtn} text-gray-700 dark:text-gray-300" onclick={() => copySegment(seg, label)}>
			<IconCopy class="h-4 w-4" /><span>Salin</span>
		</button>
		{#if !onlySegment}
			<button class="{actionBtn} text-gray-700 dark:text-gray-300" onclick={() => openSegmentDetail(seg)}>
				<IconDoc class="h-4 w-4" /><span>Detail</span>
			</button>
		{/if}
		<button
			class="{actionBtn} {speakingId === seg.id ? 'text-gold-ink dark:text-yellow-400' : 'text-gray-700 dark:text-gray-300'}"
			onclick={() => speakSegment(seg)}
		>
			{#if speakingId === seg.id}<IconStop class="h-4 w-4" /><span>Stop</span>{:else}<IconVoice class="h-4 w-4" /><span>Voice</span>{/if}
		</button>
	</div>
{/snippet}

{#snippet groupHeader(group: Audio2Caller, gap: string)}
	<button
		type="button"
		aria-expanded={isGroupOpen(group.caller)}
		onclick={() => toggleGroup(group.caller)}
		class="flex w-full items-center gap-2 border-b border-gray-200 pb-1.5 text-left text-sm font-bold tracking-wide text-gold-ink uppercase dark:border-gray-600 dark:text-yellow-400 {isGroupOpen(group.caller) ? gap : ''}"
	>
		<span class="flex-1">{group.label}</span>
		<span class="font-normal text-gray-500 normal-case dark:text-gray-400">{group.segments.length} segmen</span>
		{#if isGroupOpen(group.caller)}<IconChevronUp class="h-5 w-5 shrink-0" />{:else}<IconChevronDown class="h-5 w-5 shrink-0" />{/if}
	</button>
{/snippet}

<div>
	{#if pending}
		<div class="animate-pulse">
			<div class="h-14 rounded-2xl bg-gold/60 dark:bg-yellow-600/60"></div>
			{#if !inline}
				<div class="mt-4 space-y-4">
					{#each { length: 4 } as _, i (i)}
						<div class="h-20 rounded-xl bg-gray-200 dark:bg-gray-700"></div>
					{/each}
				</div>
			{/if}
		</div>
	{:else if loadError || !detail}
		<div class="py-12 text-center">
			<p class="text-lg text-gray-600 dark:text-gray-400">{loadError || 'Episode tidak ditemukan'}</p>
			{#if loadError && loadError !== 'Episode tidak ditemukan'}
				<button class="mt-4 mr-2 rounded-full bg-primary px-4 py-2 font-medium text-black" onclick={() => load(episodeId)}>Coba lagi</button>
			{/if}
			{#if inline}
				<button class="mt-4 rounded-full bg-primary px-4 py-2 font-medium text-black" onclick={() => oncollapse?.()}>Tutup</button>
			{:else}
				<a href="/audio" class="mt-4 inline-block rounded-full bg-primary px-4 py-2 font-medium text-black">Ke menu Audio</a>
			{/if}
		</div>
	{:else}
		<div class="overflow-hidden rounded-2xl bg-gold dark:bg-yellow-600" style:font-size="{fontSize}px">
			<!-- Episode header -->
			<div class="flex items-center gap-3 px-4 py-3">
				<button aria-label={isPlaying ? 'Jeda' : 'Putar'} class="shrink-0" onclick={togglePlay}>
					{#if isPlaying}<IconPause class="h-7 w-7 text-black" />{:else}<IconPlay class="h-7 w-7 text-black" />{/if}
				</button>
				<div class="min-w-0 flex-1">
					{#if categoryTitle}<p class="text-sm font-semibold text-black">{categoryTitle}</p>{/if}
					<p class="line-clamp-2 text-lg font-medium break-words text-black">{detail.episode.title}</p>
					{#if episodeMeta}<p class="text-sm text-black/75">{episodeMeta}</p>{/if}
				</div>
				<span class="shrink-0 text-black tabular-nums">{audio2ShortDuration(detail.episode.duration)}</span>
			</div>

			<!-- Transcript -->
			<div class="mx-3 mb-3 overflow-hidden rounded-xl bg-white dark:bg-gray-800">
				<div class="flex items-center gap-1 px-4 py-3">
					<button class="flex-1 text-left text-lg font-medium text-black dark:text-white" onclick={() => (showText = !showText)}>
						Show Teks
					</button>
					{#if showText && hasTranscript}
						<button
							onclick={toggleViewMode}
							aria-label={audio2Detail.viewMode === 'all' ? 'Ganti ke tampilan per penelepon' : 'Ganti ke tampilan semua teks'}
							class="rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 {audio2Detail.viewMode === 'caller' ? 'bg-gray-100 dark:bg-gray-700' : ''}"
						>
							{#if audio2Detail.viewMode === 'all'}
								<IconViewSeq class="h-5 w-5 text-gray-700 dark:text-gray-300" />
							{:else}
								<IconViewList class="h-5 w-5 text-gray-700 dark:text-gray-300" />
							{/if}
						</button>
					{/if}
					<button aria-label={showText ? 'Sembunyikan teks' : 'Tampilkan teks'} class="p-1.5" onclick={() => (showText = !showText)}>
						{#if showText}
							<IconChevronUp class="h-5 w-5 text-gray-700 dark:text-gray-300" />
						{:else}
							<IconChevronDown class="h-5 w-5 text-gray-700 dark:text-gray-300" />
						{/if}
					</button>
				</div>

				<!-- Folded parts stay in the HTML (hidden with CSS) so search engines index the transcript. -->
				<div class="px-3 pb-4" class:hidden={!showText}>
						{#if !hasTranscript}
							<p class="py-6 text-center text-gray-500 dark:text-gray-400">Belum ada transkrip untuk episode ini.</p>
						{:else}
							<input
								bind:value={textSearch}
								type="search"
								placeholder="Masukan kata kunci"
								enterkeyhint="search"
								class="mb-4 w-full rounded-lg bg-gray-50 px-4 py-3 text-lg text-black placeholder-gray-500 focus:outline-none dark:bg-gray-600 dark:text-white dark:placeholder-gray-300"
							/>

							{#if audio2Detail.viewMode === 'all'}
								<!-- All text -->
								<div class="space-y-4">
									{#each filteredCallers as group (group.caller)}
										<section>
											{@render groupHeader(group, 'mb-3')}
											<div class:hidden={!isGroupOpen(group.caller)}>
												{#each group.segments as seg (seg.id)}
													<article
														id="seg-{seg.id}"
														class="-mx-2 mb-5 scroll-mt-3 rounded-lg px-2 py-1 transition-colors last:mb-0 {segmentHighlightClass(seg.id)}"
													>
														<button
															class="text-left font-bold text-black hover:text-gold-ink dark:text-white dark:hover:text-yellow-400"
															onclick={() => seekTo(seg.timestamp)}
														>
															{numberById.get(seg.id) ?? ''}. {segmentCode(seg)}
															<IconPlayCircle class="-mt-0.5 ml-0.5 inline h-5 w-5 text-gold-ink dark:text-yellow-400" />
														</button>
														{#if seg.title_plain}
															<p class="mt-1 text-gray-700 dark:text-gray-300">[{seg.title_plain}]</p>
														{/if}
														<div class="audio2-content mt-2 text-black dark:text-white">{@html highlightHtml(seg.content, textSearch)}</div>
														{@render segmentActions(seg, group.label)}
													</article>
												{/each}
											</div>
										</section>
									{/each}
								</div>
							{:else}
								<!-- Per caller -->
								<div class="space-y-4">
									{#each filteredCallers as group (group.caller)}
										<section>
											{@render groupHeader(group, 'mb-2')}
												<div class="space-y-2" class:hidden={!isGroupOpen(group.caller)}>
													{#each group.segments as seg (seg.id)}
														<div
															id="seg-{seg.id}"
															class="scroll-mt-3 overflow-hidden rounded-lg border transition-colors {activeSegmentId === seg.id
																? 'border-gold dark:border-yellow-500'
																: 'border-gray-200 dark:border-gray-600'}"
														>
															<div class="flex items-start gap-2 px-3 py-2">
																<button class="min-w-0 flex-1 text-left" onclick={() => seekTo(seg.timestamp)}>
																	<span class="block font-semibold text-black dark:text-white">{segmentCode(seg)}</span>
																	{#if seg.title_plain}
																		<span class="mt-0.5 block leading-snug text-gray-700 dark:text-gray-300">[{seg.title_plain}]</span>
																	{/if}
																</button>
																<button
																	aria-label={isSegmentOpen(seg.id) ? 'Tutup isi segmen' : 'Buka isi segmen'}
																	class="shrink-0 p-1"
																	onclick={() => toggleSegment(seg.id)}
																>
																	{#if isSegmentOpen(seg.id)}
																		<IconChevronUp class="h-5 w-5 text-gray-600 dark:text-gray-400" />
																	{:else}
																		<IconChevronDown class="h-5 w-5 text-gray-600 dark:text-gray-400" />
																	{/if}
																</button>
															</div>
																<div class="border-t border-gray-200 px-3 pb-3 dark:border-gray-600" class:hidden={!isSegmentOpen(seg.id)}>
																	<div class="audio2-content mt-2 text-black dark:text-white">{@html highlightHtml(seg.content, textSearch)}</div>
																	{@render segmentActions(seg, group.label)}
																</div>
														</div>
													{/each}
												</div>
										</section>
									{/each}
								</div>
							{/if}

							{#if filteredCallers.length === 0}
								<p class="py-4 text-center text-gray-500 dark:text-gray-400">Tidak ada teks ditemukan</p>
							{/if}
						{/if}
					</div>
			</div>
		</div>
	{/if}

	<audio
		bind:this={audioEl}
		preload="metadata"
		ontimeupdate={() => audioEl && (currentTime = audioEl.currentTime)}
		onloadedmetadata={onLoadedMetadata}
		onplay={() => (isPlaying = true)}
		onpause={() => (isPlaying = false)}
		onended={() => (isPlaying = false)}
		onerror={onAudioError}
	></audio>

	<!-- Bottom player. In the list it replaces the bottom nav and is moved to <body> so it stays
	     visible while the row is swapped for its search box. -->
	<div use:portal={inline} class="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md">
		{@render abovePlayer?.()}
		{#if detail}
			<div class="pb-safe bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.1)] dark:bg-gray-800 dark:shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
				<div class="p-4">
					{#if isPlayerMinimized}
						<div class="flex items-center justify-between">
							<div class="min-w-0 flex-1">
								<p class="text-lg text-gray-500 dark:text-gray-400">{isPlaying ? 'Sedang diputar' : 'Dijeda'}</p>
								<p class="line-clamp-1 font-semibold text-black dark:text-white">{detail.episode.title}</p>
							</div>
							<button aria-label="Perbesar pemutar" class="p-2" onclick={() => (isPlayerMinimized = false)}>
								<IconMenu class="h-6 w-6 text-gray-600 dark:text-gray-400" />
							</button>
						</div>
					{:else}
						<div class="mb-2 flex items-center justify-between">
							<p class="line-clamp-1 flex-1 text-lg font-medium text-black dark:text-white">{detail.episode.title}</p>
							{#if inline}
								<button aria-label="Tutup pemutar" class="p-1" onclick={() => oncollapse?.()}>
									<IconClose class="h-5 w-5 text-gray-500 dark:text-gray-400" />
								</button>
							{/if}
						</div>
						<div class="mb-3 flex items-center gap-2">
							<input
								type="range"
								aria-label="Posisi audio"
								value={currentTime}
								max={duration || apiDuration || 0}
								step="1"
								class="player-range h-1 flex-1 cursor-pointer appearance-none rounded-full bg-gray-200 accent-primary dark:bg-gray-600"
								oninput={onScrub}
							/>
							<span class="w-24 text-right text-xs text-gray-500 tabular-nums dark:text-gray-400">
								{formatTime(currentTime)}/{formatTime(duration || apiDuration)}
							</span>
						</div>
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-4">
								<!-- Bookmark star returns once user bookmarks are ported to the new API. -->
								<button aria-label="Bagikan" class="p-1" onclick={share}>
									<IconShare class="h-6 w-6 text-gray-600 dark:text-gray-400" />
								</button>
							</div>
							<div class="flex items-center gap-2">
								<button aria-label="Mundur 10 detik" class="p-2" onclick={() => skip(-10)}>
									<IconRewind class="h-6 w-6 text-gray-700 dark:text-gray-300" />
								</button>
								<button
									aria-label={isPlaying ? 'Jeda' : 'Putar'}
									onclick={togglePlay}
									class="flex h-12 w-12 items-center justify-center rounded-full bg-primary dark:bg-yellow-500"
								>
									{#if isPlaying}<IconPause class="h-7 w-7 text-black" />{:else}<IconPlay class="h-7 w-7 text-black" />{/if}
								</button>
								<button aria-label="Maju 10 detik" class="p-2" onclick={() => skip(10)}>
									<IconForward class="h-6 w-6 text-gray-700 dark:text-gray-300" />
								</button>
							</div>
							<button aria-label="Perkecil pemutar" class="p-1" onclick={() => (isPlayerMinimized = true)}>
								<IconMinus class="h-6 w-6 text-gray-600 dark:text-gray-400" />
							</button>
						</div>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>
