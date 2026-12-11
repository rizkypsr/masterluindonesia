<script lang="ts">
	// One Audio episode: sticky top bar (back, title, Cari / Unduh / Bingkai), a row of three transcript
	// layouts (Penuh, Penelepon + Judul, Penelepon) that turns into the search box, then the transcript.
	// Playback goes through the shared player (#lib/stores/player), so it continues on the list.
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { fetchDetail } from '#lib/api/audio2.js';
	import { ApiError } from '#lib/api/client.js';
	import { speak, stopSpeech } from '#lib/utils/speech.js';
	import { audio2Prefs, loadAudio2Prefs, setAudio2Pref, type Audio2TextView } from '#lib/stores/audio2.svelte.js';
	import { player } from '#lib/stores/player.svelte.js';
	import { shareLink, ui } from '#lib/stores/ui.svelte.js';
	import type { Audio2Caller, Audio2Detail, Audio2Segment } from '#lib/types/audio2.js';
	import { audio2DetailHref, audio2ErrorHint, audio2FormatDate, highlightHtml, highlightText, plainText } from '#lib/utils/audio2.js';
	import IconAlert from '~icons/mdi/alert-circle-outline';
	import IconBack from '~icons/mdi/chevron-left';
	import IconSearch from '~icons/mdi/magnify';
	import IconDownload from '~icons/mdi/download';
	import IconFrame from '~icons/mdi/crop-square';
	import IconFull from '~icons/mdi/text-long';
	import IconTitles from '~icons/mdi/format-list-text';
	import IconPeople from '~icons/mdi/account-group';
	import IconPlay from '~icons/mdi/play';
	import IconClose from '~icons/mdi/close';
	import IconUp from '~icons/mdi/chevron-up';
	import IconDown from '~icons/mdi/chevron-down';
	import IconCopy from '~icons/mdi/content-copy';
	import IconDoc from '~icons/mdi/file-document-outline';
	import IconVoice from '~icons/mdi/account-voice';
	import IconStop from '~icons/mdi/stop';
	import IconShare from '~icons/mdi/share-variant';

	interface Props {
		episodeId: number | string;
		/** Detail already loaded (prerendered page / route load): rendered right away, no fetch. */
		initial?: Audio2Detail | null;
		/** Segment to scroll to and highlight once loaded. */
		segmentId?: number | null;
		/** Seconds to seek to once loaded (defaults to the segment's timestamp). */
		startAt?: number | null;
		/** Transcript text size in px. */
		fontSize?: number;
		/** Start playing once loaded (the list opens an episode by tapping its row). */
		autoplay?: boolean;
		/** Show only `segmentId` (what a segment's "Detail" button opens). */
		onlySegment?: boolean;
		onback: () => void;
		onloaded?: (detail: Audio2Detail) => void;
	}

	let {
		episodeId,
		initial = null,
		segmentId = null,
		startAt = null,
		fontSize = 18,
		autoplay = false,
		onlySegment = false,
		onback,
		onloaded
	}: Props = $props();

	// svelte-ignore state_referenced_locally
	let detail = $state<Audio2Detail | null>(initial);
	// svelte-ignore state_referenced_locally
	let pending = $state(!initial);
	let loadError = $state('');
	let loadHint = $state('');

	const VIEWS: { value: Audio2TextView; label: string; icon: typeof IconFull }[] = [
		{ value: 'full', label: 'Penuh', icon: IconFull },
		{ value: 'titles', label: 'Penelepon + Judul', icon: IconTitles },
		{ value: 'people', label: 'Penelepon', icon: IconPeople }
	];
	const view = $derived(audio2Prefs.textView);

	const episodeMeta = $derived.by(() => {
		if (!detail) return '';
		const ep = detail.episode;
		return [audio2FormatDate(ep.aired_on), ep.segment_count ? `${ep.segment_count} segmen` : ''].filter(Boolean).join(' · ');
	});

	// Segment numbering runs across the whole episode, in API order.
	const allSegments = $derived((detail?.callers ?? []).flatMap((c) => c.segments));
	const hasTranscript = $derived(allSegments.length > 0);
	const numberById = $derived(new Map(allSegments.map((s, i) => [s.id, i + 1])));
	const segmentCode = (seg: Audio2Segment) => [seg.code, seg.timestamp_formatted].filter(Boolean).join(' ');
	const segmentTitle = (seg: Audio2Segment) => seg.title_plain || seg.title || '';
	// Plain text per segment, computed once per load (used by search, copy, voice and download).
	const plainById = $derived(new Map(allSegments.map((s) => [s.id, plainText(s.content)])));

	const callers = $derived.by<Audio2Caller[]>(() => {
		const list = (detail?.callers ?? []).filter((c) => c.segments.length > 0);
		if (!onlySegment || segmentId == null) return list;
		return list.map((c) => ({ ...c, segments: c.segments.filter((s) => s.id === segmentId) })).filter((c) => c.segments.length > 0);
	});

	// ---------------- Open / folded parts ----------------
	let expanded = $state(new Set<number>()); // "Penelepon + Judul": segments whose text is shown
	let openGroups = $state(new Set<number>()); // "Penelepon": callers that are open
	let focusSegmentId = $state<number | null>(null);
	const toggle = (set: Set<number>, id: number) => {
		const next = new Set(set);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		return next;
	};

	function setView(v: Audio2TextView) {
		setAudio2Pref('textView', v);
	}

	/** Show one segment in the current layout (unfold it) and scroll to it. */
	async function revealSegment(id: number, highlight = true) {
		const group = detail?.callers.find((c) => c.segments.some((s) => s.id === id));
		if (group) openGroups = new Set(openGroups).add(group.caller);
		expanded = new Set(expanded).add(id);
		if (highlight) focusSegmentId = id;
		await tick();
		document.getElementById(`seg-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	// ---------------- Search: titles only, or the text with jumps between hits ----------------
	let searchOpen = $state(false);
	let searchScope = $state<'judul' | 'isi'>('judul');
	let query = $state('');
	let appliedQuery = $state(''); // `query` after a short pause, so long transcripts are not re-marked on every key
	let searchInput = $state<HTMLInputElement | null>(null);
	let queryTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		const q = query.trim();
		clearTimeout(queryTimer);
		queryTimer = setTimeout(() => (appliedQuery = q), q ? 200 : 0);
		return () => clearTimeout(queryTimer);
	});

	async function openSearch() {
		searchOpen = true;
		await tick();
		searchInput?.focus();
	}
	function closeSearch() {
		searchOpen = false;
		query = '';
		appliedQuery = '';
		hitIndex = 0;
		hitCount = 0;
	}

	const titleHits = $derived.by(() => {
		const q = appliedQuery.toLowerCase();
		if (!searchOpen || searchScope !== 'judul' || !q) return [];
		return callers.flatMap((c) => c.segments).filter((s) => segmentTitle(s).toLowerCase().includes(q) || (s.code ?? '').toLowerCase().includes(q));
	});

	function openTitleHit(seg: Audio2Segment) {
		closeSearch();
		revealSegment(seg.id);
	}

	// Text search: every match is a <mark>; the arrows walk through them.
	const textSearching = $derived(searchOpen && searchScope === 'isi' && appliedQuery !== '');
	let contentEl = $state<HTMLElement | null>(null);
	let hitCount = $state(0);
	let hitIndex = $state(0);
	$effect(() => {
		void [textSearching, appliedQuery, callers];
		tick().then(() => {
			const marks = textSearching ? (contentEl?.querySelectorAll('mark') ?? []) : [];
			hitCount = marks.length;
			hitIndex = 0;
			if (marks.length) showHit(0, 'auto');
		});
	});
	function showHit(i: number, behavior: ScrollBehavior = 'smooth') {
		const marks = contentEl?.querySelectorAll<HTMLElement>('mark');
		if (!marks?.length) return;
		hitIndex = (i + marks.length) % marks.length;
		marks.forEach((m, k) => m.classList.toggle('current-hit', k === hitIndex));
		marks[hitIndex].scrollIntoView({ behavior, block: 'center' });
	}

	// ---------------- Playback (shared player) ----------------
	const playingHere = $derived(detail != null && player.isCurrent(detail.episode.id));
	const activeSegmentId = $derived(playingHere ? player.activeSegmentId : null);

	function playFrom(seg: Audio2Segment) {
		if (!detail) return;
		player.set(detail);
		player.seek(seg.timestamp);
	}

	// ---------------- Load + deep link ----------------
	let loadSeq = 0;
	async function load(id: number | string) {
		const seq = ++loadSeq;
		focusSegmentId = null;
		expanded = new Set();
		openGroups = new Set();
		closeSearch();
		pending = true;
		loadError = '';
		loadHint = '';
		let data: Audio2Detail | null = initial && String(initial.episode.id) === String(id) ? initial : null;
		try {
			data ??= await fetchDetail(String(id));
		} catch (e) {
			if (seq !== loadSeq) return;
			const missing = e instanceof ApiError && e.status === 404;
			loadError = missing ? 'Episode tidak ditemukan' : 'Gagal memuat episode';
			loadHint = missing ? 'Episode ini mungkin sudah dihapus atau tautannya salah.' : audio2ErrorHint(e);
			console.error('Failed to load Audio 2 episode', e);
		}
		if (seq !== loadSeq) return;
		detail = data;
		pending = false;
		if (!data) return;
		onloaded?.(data);

		const segment = segmentId != null ? allSegments.find((s) => s.id === segmentId) : undefined;
		const start = startAt ?? segment?.timestamp;
		// Take over the player when asked to play, or when it is not busy with another episode.
		if (autoplay || start != null || !player.isPlaying) player.set(data);
		if (segment) await revealSegment(segment.id);
		if (start != null) player.seek(start);
		else if (autoplay) player.play();
	}

	// Reload only when the episode changes (untrack: load reads other state).
	$effect(() => {
		const id = episodeId;
		untrack(() => load(id));
	});

	onMount(() => {
		// Saved layout / frame (after hydration, so the prerendered HTML matches the first render).
		if (loadAudio2Prefs() && segmentId != null) revealSegment(segmentId);
		return () => {
			window.speechSynthesis?.cancel();
			clearTimeout(queryTimer);
		};
	});

	// ---------------- Segment actions ----------------
	/** Segment heading as in the old site's text: the code line, then "[title]" right below it. */
	const segmentHeading = (seg: Audio2Segment) => [segmentCode(seg), segmentTitle(seg) ? `[${segmentTitle(seg)}]` : ''].filter(Boolean).join('\n');

	async function copySegment(seg: Audio2Segment) {
		const text = [segmentHeading(seg), (plainById.get(seg.id) ?? '').trim()].filter(Boolean).join('\n\n');
		try {
			await navigator.clipboard.writeText(text);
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

	function openSegmentDetail(seg: Audio2Segment) {
		if (!detail) return;
		goto(audio2DetailHref(detail.episode.id, { segmentId: seg.id, timestamp: seg.timestamp, only: true }));
	}

	/** Share the segment's own Detail page (the one segment, seeked to its timestamp). */
	function shareSegment(seg: Audio2Segment) {
		if (!detail) return;
		const href = audio2DetailHref(detail.episode.id, { segmentId: seg.id, timestamp: seg.timestamp, only: true });
		const title = [detail.episode.title, seg.timestamp_formatted].filter(Boolean).join(' ');
		shareLink(title, new URL(href, location.origin).toString(), segmentHeading(seg));
	}

	/** The whole episode as a .txt, built from the transcript already on the page. */
	function download() {
		if (!detail) return;
		const ep = detail.episode;
		const lines = [ep.title, ''];
		for (const c of detail.callers) {
			if (!c.segments.length) continue;
			lines.push('', c.label.toUpperCase(), '');
			for (const s of c.segments) {
				lines.push(`${numberById.get(s.id) ?? ''}. ${segmentHeading(s)}`, '');
				lines.push((plainById.get(s.id) ?? '').trim(), '');
			}
		}
		const blob = new Blob([lines.join('\n').replace(/\n{3,}/g, '\n\n')], { type: 'text/plain;charset=utf-8' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `${ep.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'transkrip'}.txt`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	}

	const iconBtn = 'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700';
	const actionBtn = 'flex min-h-11 items-center gap-1 text-sm hover:text-gold-ink dark:hover:text-yellow-400';
	const segBg = (id: number) =>
		focusSegmentId === id ? 'bg-yellow-100 dark:bg-gray-700' : activeSegmentId === id ? 'bg-yellow-50 dark:bg-yellow-400/[0.07]' : '';
</script>

{#snippet callerLabel(group: Audio2Caller)}
	<div class="flex items-baseline justify-between border-b border-gray-200 px-3.5 pt-3.5 pb-1.5 text-[13px] font-bold tracking-wide text-gold-ink uppercase dark:border-gray-700 dark:text-yellow-400">
		<span>{group.label}</span>
		<span class="font-normal tracking-normal text-gray-500 normal-case dark:text-gray-400">{group.segments.length} segmen</span>
	</div>
{/snippet}

{#snippet actions(seg: Audio2Segment, label: string)}
	<div class="mt-1 flex flex-wrap items-center gap-x-4 text-gray-600 dark:text-gray-400">
		<button class={actionBtn} onclick={() => copySegment(seg)}><IconCopy class="h-4 w-4" />Salin</button>
		{#if !onlySegment}
			<button class={actionBtn} onclick={() => openSegmentDetail(seg)}><IconDoc class="h-4 w-4" />Detail</button>
		{/if}
		<button class={actionBtn} onclick={() => shareSegment(seg)}><IconShare class="h-4 w-4" />Bagikan</button>
		<button class="{actionBtn} {speakingId === seg.id ? 'text-gold-ink dark:text-yellow-400' : ''}" onclick={() => speakSegment(seg)}>
			{#if speakingId === seg.id}<IconStop class="h-4 w-4" />Stop{:else}<IconVoice class="h-4 w-4" />Voice{/if}
		</button>
	</div>
{/snippet}

<!-- One segment with its text (Penuh, Penelepon, and text search). -->
{#snippet segment(seg: Audio2Segment, label: string, mark: string)}
	<article id="seg-{seg.id}" class="scroll-mt-36 border-b border-gray-200 px-3.5 py-3 transition-colors last:border-b-0 dark:border-gray-700 {segBg(seg.id)}">
		<button
			onclick={() => playFrom(seg)}
			aria-label="Putar dari {seg.timestamp_formatted}"
			class="-my-1 flex min-h-11 items-center gap-2 text-left text-[1.05em] leading-snug font-bold text-black hover:text-gold-ink dark:text-white dark:hover:text-yellow-400"
		>
			<span>{numberById.get(seg.id) ?? ''}. {@html highlightText(segmentCode(seg), mark)}</span>
			<IconPlay class="h-[18px] w-[18px] shrink-0 text-gold-ink dark:text-yellow-400" />
		</button>
		{#if segmentTitle(seg)}
			<h3 class="mb-1.5 leading-snug text-gray-700 dark:text-gray-300">[{@html highlightText(segmentTitle(seg), mark)}]</h3>
		{/if}
		<div class="audio2-content leading-[1.55] text-gray-800 dark:text-gray-300">{@html highlightHtml(seg.content, mark)}</div>
		{@render actions(seg, label)}
	</article>
{/snippet}

<div class="min-h-full" style:font-size="{fontSize}px">
	<!-- Sticky: top bar, then the layout row (or the search box) -->
	<div class="sticky top-0 z-20 bg-white shadow-sm dark:bg-gray-800">
		<div class="flex min-h-[68px] items-center pr-1">
			<button aria-label="Kembali" onclick={onback} class="flex h-11 w-10 shrink-0 items-center justify-center text-black dark:text-white">
				<IconBack class="h-7 w-7" />
			</button>
			<div class="min-w-0 flex-1 py-1.5 leading-tight">
				{#if detail}
					<p class="truncate text-xs font-bold text-gold-ink dark:text-yellow-400">{detail.category.title}</p>
					<h1 class="truncate text-[17px] font-medium text-black dark:text-white">{detail.episode.title}</h1>
					{#if episodeMeta}<p class="truncate text-xs text-gray-500 dark:text-gray-400">{episodeMeta}</p>{/if}
				{:else if pending}
					<div class="space-y-1.5" aria-hidden="true">
						<div class="h-3 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
						<div class="h-4 w-40 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
					</div>
				{:else}
					<h1 class="truncate text-[17px] font-medium text-black dark:text-white">Audio</h1>
				{/if}
			</div>
			{#if detail && hasTranscript}
				<button aria-label="Cari" aria-pressed={searchOpen} onclick={() => (searchOpen ? closeSearch() : openSearch())} class="{iconBtn} {searchOpen ? 'text-gold-ink dark:text-yellow-400' : ''}">
					<IconSearch class="h-6 w-6" />
				</button>
				<button aria-label="Unduh teks" onclick={download} class={iconBtn}><IconDownload class="h-6 w-6" /></button>
				<button
					aria-label="Bingkai"
					aria-pressed={audio2Prefs.frame}
					onclick={() => setAudio2Pref('frame', !audio2Prefs.frame)}
					class="{iconBtn} {audio2Prefs.frame ? 'bg-yellow-400/15 text-gold-ink dark:text-yellow-400' : ''}"
				>
					<IconFrame class="h-6 w-6" />
				</button>
			{/if}
		</div>

		{#if detail && hasTranscript}
			<div class="flex min-h-14 items-center gap-2.5 border-t border-gray-200 py-1.5 pr-2 pl-3 dark:border-gray-700">
				{#if !searchOpen}
					<div class="flex rounded-xl bg-gray-100 p-[3px] dark:bg-gray-900" role="group" aria-label="Tampilan teks">
						{#each VIEWS as v (v.value)}
							<button
								aria-label={v.label}
								aria-pressed={view === v.value}
								onclick={() => setView(v.value)}
								class="flex h-11 w-12 items-center justify-center rounded-[9px] transition-colors {view === v.value
									? 'bg-primary text-black dark:bg-yellow-500'
									: 'text-gray-500 dark:text-gray-400'}"
							>
								<v.icon class="h-[22px] w-[22px]" />
							</button>
						{/each}
					</div>
					<span class="truncate text-[13.5px] text-gray-500 dark:text-gray-400">{VIEWS.find((v) => v.value === view)?.label}</span>
				{:else}
					<div class="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-[11px] bg-gray-100 pr-1 pl-3 dark:bg-gray-700">
						<IconSearch class="h-5 w-5 shrink-0 text-gray-500 dark:text-gray-400" />
						<input
							bind:this={searchInput}
							bind:value={query}
							type="search"
							enterkeyhint="search"
							aria-label={searchScope === 'judul' ? 'Cari judul segmen' : 'Cari dalam teks'}
							placeholder="Cari..."
							onkeydown={(e) => {
								if (e.key === 'Escape') closeSearch();
								else if (e.key === 'Enter' && textSearching) showHit(hitIndex + (e.shiftKey ? -1 : 1));
							}}
							class="min-w-0 flex-1 bg-transparent text-black placeholder-gray-500 focus:outline-none dark:text-white dark:placeholder-gray-400"
						/>
						<div class="flex shrink-0 rounded-lg bg-white p-0.5 dark:bg-gray-900" role="group" aria-label="Cari di">
							{#each [['judul', 'Judul'], ['isi', 'Isi']] as [value, label] (value)}
								<button
									aria-pressed={searchScope === value}
									onclick={() => (searchScope = value as 'judul' | 'isi')}
									class="h-9 rounded-md px-2.5 text-[13.5px] {searchScope === value ? 'bg-primary font-medium text-black dark:bg-yellow-500' : 'text-gray-500 dark:text-gray-400'}"
								>
									{label}
								</button>
							{/each}
						</div>
					</div>
					<button aria-label="Tutup pencarian" onclick={closeSearch} class={iconBtn}><IconClose class="h-6 w-6" /></button>
				{/if}
			</div>

			{#if searchOpen && appliedQuery}
				<div class="flex min-h-9 items-center justify-between border-t border-gray-200 pr-1 pl-3.5 text-[13.5px] text-gray-500 dark:border-gray-700 dark:text-gray-400" aria-live="polite">
					{#if searchScope === 'judul'}
						<span class="py-2">{titleHits.length ? `${titleHits.length} judul cocok` : 'Tidak ada judul yang cocok'}</span>
					{:else}
						<span>{hitCount ? `${hitIndex + 1} dari ${hitCount} temuan` : 'Tidak ada temuan'}</span>
						{#if hitCount}
							<div class="flex">
								<button aria-label="Temuan sebelumnya" onclick={() => showHit(hitIndex - 1)} class={iconBtn}><IconUp class="h-6 w-6" /></button>
								<button aria-label="Temuan berikutnya" onclick={() => showHit(hitIndex + 1)} class={iconBtn}><IconDown class="h-6 w-6" /></button>
							</div>
						{/if}
					{/if}
				</div>
			{/if}
		{/if}
	</div>

	{#if pending}
		<div class="space-y-4 p-4" aria-hidden="true">
			{#each { length: 4 } as _, i (i)}
				<div class="h-20 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-700"></div>
			{/each}
		</div>
	{:else if loadError || !detail}
		<div class="px-6 py-12 text-center" role="alert">
			<IconAlert class="mx-auto mb-2 h-10 w-10 text-gray-400 dark:text-gray-500" aria-hidden="true" />
			<p class="text-lg font-medium text-black dark:text-white">{loadError || 'Episode tidak ditemukan'}</p>
			<p class="mx-auto mt-1 mb-2 max-w-xs text-sm text-gray-500 dark:text-gray-400">
				{loadHint || 'Episode ini mungkin sudah dihapus atau tautannya salah.'}
			</p>
			{#if loadError && loadError !== 'Episode tidak ditemukan'}
				<button class="mt-4 mr-2 min-h-11 rounded-full bg-primary px-4 py-2 font-medium text-black" onclick={() => load(episodeId)}>Coba lagi</button>
			{/if}
			<a href="/audio" class="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-4 py-2 font-medium text-black">Ke menu Audio</a>
		</div>
	{:else if !hasTranscript}
		<p class="px-4 py-12 text-center text-gray-500 dark:text-gray-400">Belum ada transkrip untuk episode ini.</p>
	{:else}
		<div class={audio2Prefs.frame ? 'm-3 rounded-2xl bg-[#c58b2c] p-2.5' : ''}>
			<div bind:this={contentEl} class={audio2Prefs.frame ? 'overflow-hidden rounded-xl bg-white dark:bg-gray-800' : ''}>
				{#if searchOpen && searchScope === 'judul' && appliedQuery}
					<!-- Title search: matching titles; a tap shows that segment -->
					{#each titleHits as seg (seg.id)}
						<button onclick={() => openTitleHit(seg)} class="flex min-h-[52px] w-full items-center gap-3 border-b border-gray-200 pr-2 pl-3.5 text-left dark:border-gray-700">
							<span class="w-[58px] shrink-0 text-[0.75em] text-gray-500 tabular-nums dark:text-gray-400">{seg.timestamp_formatted}</span>
							<span class="flex-1 py-2 text-[0.875em] leading-snug text-black dark:text-white">{@html highlightText(segmentTitle(seg) || segmentCode(seg), appliedQuery)}</span>
						</button>
					{/each}
				{:else if textSearching || view === 'full'}
					<!-- Penuh: all text, top to bottom (also the text search, with every hit marked) -->
					{#each callers as group (group.caller)}
						<section>
							{@render callerLabel(group)}
							{#each group.segments as seg (seg.id)}
								{@render segment(seg, group.label, textSearching ? appliedQuery : '')}
							{/each}
						</section>
					{/each}
				{:else if view === 'titles'}
					<!-- Penelepon + Judul: time and title per caller; tap a title for its text, ▶ to play from there -->
					{#each callers as group (group.caller)}
						<section>
							{@render callerLabel(group)}
							{#each group.segments as seg (seg.id)}
								<div id="seg-{seg.id}" class="scroll-mt-36 border-b border-gray-200 dark:border-gray-700 {segBg(seg.id)}">
									<div class="flex min-h-[52px] items-center gap-3 pr-1 pl-3.5">
										<span class="w-[58px] shrink-0 text-[0.75em] tabular-nums {activeSegmentId === seg.id ? 'text-gold-ink dark:text-yellow-400' : 'text-gray-500 dark:text-gray-400'}">
											{seg.timestamp_formatted}
										</span>
										<button
											aria-expanded={expanded.has(seg.id)}
											onclick={() => (expanded = toggle(expanded, seg.id))}
											class="min-w-0 flex-1 py-2 text-left text-[0.875em] leading-snug text-black dark:text-white"
										>
											{segmentTitle(seg) || segmentCode(seg)}
										</button>
										<button aria-label="Putar dari {seg.timestamp_formatted}" onclick={() => playFrom(seg)} class={iconBtn}>
											<IconPlay class="h-5 w-5" />
										</button>
									</div>
									{#if expanded.has(seg.id)}
										<div class="px-3.5 pb-3">
											<div class="audio2-content leading-[1.55] text-gray-800 dark:text-gray-300">{@html seg.content}</div>
											{@render actions(seg, group.label)}
										</div>
									{/if}
								</div>
							{/each}
						</section>
					{/each}
				{:else}
					<!-- Penelepon: one row per caller; open one to read all its segments -->
					{#each callers as group (group.caller)}
						{@const open = openGroups.has(group.caller)}
						<section class="border-b border-gray-200 last:border-b-0 dark:border-gray-700">
							<button
								aria-expanded={open}
								onclick={() => (openGroups = toggle(openGroups, group.caller))}
								class="flex min-h-14 w-full items-center gap-2.5 pr-2 pl-3.5 text-left"
							>
								<span class="flex-1 font-medium text-black dark:text-white" style:font-size="16px">{group.label}</span>
								<span class="text-[13.5px] text-gray-500 dark:text-gray-400">{group.segments.length} segmen</span>
								<span class="flex h-11 w-11 items-center justify-center text-gray-600 dark:text-gray-300">
									{#if open}<IconUp class="h-6 w-6" />{:else}<IconDown class="h-6 w-6" />{/if}
								</span>
							</button>
							{#if open}
								<div class="border-t border-gray-200 dark:border-gray-700">
									{#each group.segments as seg (seg.id)}
										{@render segment(seg, group.label, '')}
									{/each}
								</div>
							{/if}
						</section>
					{/each}
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	:global(mark.current-hit) {
		background: var(--color-yellow-500) !important;
		box-shadow: 0 0 0 2px var(--color-gray-900);
		border-radius: 3px;
	}
	:global(.dark mark.current-hit) {
		box-shadow: 0 0 0 2px #fff;
	}
</style>
