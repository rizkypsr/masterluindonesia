<script lang="ts">
	// Listen and read along: the YouTube video of a book chapter stays in place while the chapter's text
	// scrolls below it, every page in one go (no page turns while listening). For chapters linked to a
	// plain YouTube video; those linked to a video group open /video/play/[id] instead.
	// The video can be made small while it plays: the same player in a thin bar, with its own play button
	// (YouTube's controls do not fit there).
	// It can also be hidden for the text alone. That stops it (YouTube does not allow sound without the
	// video); shown again, it goes on from where it was.
	// `?page=`: the page of the chapter to start at (the one open in the reader).
	// Not prerendered: static/.htaccess sends this address to the app shell. Out of search results and
	// the sitemap: the chapter page is the one to find.
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import YouTubePlayer from '#lib/components/video/YouTubePlayer.svelte';
	import { fetchChapterContents, type ChapterContents } from '#lib/api/books.js';
	import { ApiError } from '#lib/api/client.js';
	import { formatTime } from '#lib/stores/player.svelte.js';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { shareLink } from '#lib/stores/ui.svelte.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import { processHtmlForDisplay } from '#lib/utils/bookHtml.js';
	import IconAlert from '~icons/mdi/alert-circle-outline';
	import IconBack from '~icons/mdi/arrow-left';
	import IconChevronDown from '~icons/mdi/chevron-down';
	import IconChevronUp from '~icons/mdi/chevron-up';
	import IconPause from '~icons/mdi/pause';
	import IconPlay from '~icons/mdi/play';
	import IconShare from '~icons/mdi/share-variant-outline';
	import IconVideo from '~icons/mdi/video-outline';
	import IconVideoOff from '~icons/mdi/video-off-outline';

	const chapterId = $derived(page.params.chapterId ?? '');

	let chapter = $state<ChapterContents | null>(null);
	let error = $state<{ title: string; hint: string; retry: boolean } | null>(null);
	let contentEl = $state<HTMLElement | null>(null);
	let sections = $state<HTMLElement[]>([]);
	/** The page being read (index in `pages`). */
	let index = $state(0);
	let fontSize = $state(18);
	let toolsOpen = $state(false);

	let player = $state<{ toggle: () => void } | null>(null);
	let playing = $state(false);
	let controllable = $state(true);
	let seconds = $state(0);
	let minimized = $state(false);
	/** The player has replaced the thumbnail. */
	let started = $state(false);
	let hidden = $state(false);

	function toggleVideo() {
		hidden = !hidden;
		// Hiding removes the player; `seconds` stays, as the start of the next one.
		playing = false;
		started = false;
		controllable = true;
	}

	const pages = $derived(chapter?.contents ?? []);
	const bookTitle = $derived(chapter?.book_title ?? '');
	const title = $derived(chapter?.chapter_title || bookTitle || 'Video');

	async function load(id: string) {
		chapter = null;
		error = null;
		index = 0;
		playing = false;
		controllable = true;
		seconds = 0;
		started = false;
		try {
			const data = await fetchChapterContents(id);
			if (id !== chapterId) return;
			chapter = data;
			await tick();
			const start = data.contents.findIndex((c) => c.page === Number(page.url.searchParams.get('page')));
			if (start > 0) goToPage(start);
		} catch (e) {
			console.error('Failed to load the chapter video', e);
			if (id !== chapterId) return;
			error =
				e instanceof ApiError && e.status === 404
					? { title: 'Bab tidak ditemukan', hint: 'Bab ini mungkin sudah dihapus.', retry: false }
					: { title: 'Gagal memuat bab', hint: audio2ErrorHint(e), retry: true };
		}
	}
	$effect(() => {
		load(chapterId);
	});

	// Page indicator: follows the text as it scrolls. Near the end short pages cannot reach the top of
	// the screen, so a page picked from the list stays the current one until the text is scrolled again.
	let pickedAt = -1;
	function goToPage(i: number) {
		const el = sections[i];
		if (!contentEl || !el) return;
		contentEl.scrollTop += el.getBoundingClientRect().top - contentEl.getBoundingClientRect().top;
		pickedAt = contentEl.scrollTop;
		index = i;
	}
	function trackPage() {
		if (!contentEl || Math.abs(contentEl.scrollTop - pickedAt) < 2) return;
		pickedAt = -1;
		const { scrollTop, clientHeight, scrollHeight } = contentEl;
		if (scrollTop + clientHeight >= scrollHeight - 2) {
			index = Math.max(0, pages.length - 1);
			return;
		}
		// The page under a line a third of the way down.
		const line = contentEl.getBoundingClientRect().top + clientHeight / 3;
		const below = pages.findIndex((_, i) => (sections[i]?.getBoundingClientRect().top ?? 0) > line);
		index = below === -1 ? pages.length - 1 : Math.max(0, below - 1);
	}
</script>

<Seo {title} path="/book/{chapterId}/video" noindex />

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<header class="flex min-h-16 shrink-0 items-center gap-1 py-2 pr-2 pl-4 {hidden ? 'border-b border-gray-200 dark:border-gray-700' : ''}">
		<button
			aria-label="Kembali"
			onclick={() => goBack(`/book/${chapterId}`, { replace: true })}
			class="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
		>
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
		<div class="min-w-0 flex-1">
			<h1 class="truncate text-lg leading-snug font-semibold text-black dark:text-white">{title}</h1>
			{#if bookTitle && bookTitle !== title}<p class="truncate text-sm text-gray-600 dark:text-gray-400">{bookTitle}</p>{/if}
		</div>
		{#if chapter?.youtube_id}
			<button
				aria-label={hidden ? 'Tampilkan video' : 'Sembunyikan video'}
				onclick={toggleVideo}
				class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
			>
				{#if hidden}<IconVideo class="h-6 w-6 text-black dark:text-white" />{:else}<IconVideoOff class="h-6 w-6 text-black dark:text-white" />{/if}
			</button>
		{/if}
		{#if chapter}
			<button
				aria-label="Bagikan"
				onclick={() => shareLink(title, `${location.origin}/book/${chapterId}/video`, title)}
				class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
			>
				<IconShare class="h-6 w-6 text-black dark:text-white" />
			</button>
		{/if}
	</header>

	{#if error}
		<div class="flex flex-col items-center px-4 py-10 text-center" role="alert">
			<IconAlert class="mb-2 h-11 w-11 text-gray-400 dark:text-gray-500" aria-hidden="true" />
			<p class="text-lg font-medium text-black dark:text-white">{error.title}</p>
			<p class="mt-1 max-w-xs text-sm text-gray-500 dark:text-gray-400">{error.hint}</p>
			{#if error.retry}
				<button onclick={() => load(chapterId)} class="mt-4 min-h-11 rounded-full bg-primary px-5 py-2 font-medium text-black">Coba lagi</button>
			{/if}
		</div>
	{:else}
		{#if !hidden}
			<!-- Stays in place. Narrower than the page to leave room for reading, and never taller than 45% of the screen (a phone on its side). -->
			<div class="relative z-10 shrink-0 bg-black {minimized ? 'flex items-center gap-3 px-4 py-2' : ''}">
				<!-- Only the size changes: moving the player in the page would restart the video. -->
				<div class="relative {minimized ? 'w-28 shrink-0' : 'mx-auto max-w-[min(20rem,45dvh*16/9)]'}">
					{#if !chapter}
						<div class="aspect-video animate-pulse bg-gray-200 dark:bg-gray-700"></div>
					{:else if chapter.youtube_id}
						{#key chapter.youtube_id}
							<YouTubePlayer bind:this={player} bind:playing bind:controllable youtubeId={chapter.youtube_id} start={seconds} ontime={(s) => ((seconds = s), (started = true))} />
						{/key}
					{:else}
						<div class="flex aspect-video items-center justify-center">
							<p class="text-gray-300">Video belum tersedia</p>
						</div>
					{/if}
					{#if minimized && started}
						<!-- Once started, the small picture opens the video again (before that it is a play button); the tab below does the same for the keyboard. -->
						<button tabindex="-1" aria-hidden="true" class="absolute inset-0" onclick={() => (minimized = false)}></button>
					{/if}
				</div>
				{#if minimized}
					{#if controllable}
						<button
							aria-label={playing ? 'Jeda video' : 'Putar video'}
							onclick={() => player?.toggle()}
							class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-black"
						>
							{#if playing}<IconPause class="h-6 w-6" />{:else}<IconPlay class="h-6 w-6" />{/if}
						</button>
					{/if}
					<span class="text-base text-white tabular-nums">{formatTime(seconds)}</span>
				{/if}
				{#if chapter?.youtube_id}
					<button
						aria-label={minimized ? 'Besarkan video' : 'Kecilkan video'}
						onclick={() => (minimized = !minimized)}
						class="absolute top-full left-1/2 flex h-6 w-14 -translate-x-1/2 items-center justify-center rounded-b-lg bg-black text-white before:absolute before:-inset-x-1 before:-top-1 before:-bottom-4 before:content-['']"
					>
						{#if minimized}<IconChevronDown class="h-5 w-5" />{:else}<IconChevronUp class="h-5 w-5" />{/if}
					</button>
				{/if}
			</div>
		{/if}

		<!-- svelte-ignore a11y_no_noninteractive_tabindex (a scroll area needs focus for the arrow keys) -->
		<div bind:this={contentEl} onscroll={trackPage} role="region" aria-label="Isi bab" tabindex="0" class="flex-1 overflow-y-auto px-4 pb-24 focus:outline-none {hidden ? 'pt-5' : 'pt-9'}">
			{#if !chapter}
				<div class="animate-pulse space-y-3">
					{#each ['w-3/4', 'w-full', 'w-full', 'w-5/6', 'w-full', 'w-2/3'] as w, i (i)}
						<div class="h-5 rounded bg-gray-200 dark:bg-gray-700 {w}"></div>
					{/each}
				</div>
			{:else}
				{#each pages as c, i (i)}
					<section bind:this={sections[i]}>
						{#if i > 0}
							<p class="flex items-center gap-3 py-6 text-sm text-gray-600 before:h-px before:flex-1 before:bg-gray-300 after:h-px after:flex-1 after:bg-gray-300 dark:text-gray-400 dark:before:bg-gray-600 dark:after:bg-gray-600">
								Halaman {c.page}
							</p>
						{/if}
						<div class="leading-relaxed whitespace-pre-line text-black dark:text-white" style:font-size="{fontSize}px">{@html processHtmlForDisplay(c.content)}</div>
					</section>
				{:else}
					<p class="py-8 text-center text-gray-500 dark:text-gray-400">Teks bab ini belum tersedia</p>
				{/each}
			{/if}
		</div>

		<div class="relative shrink-0">
			{#if pages.length > 1}
				<!-- The list is the phone's own picker, laid invisibly over the indicator. -->
				<div class="absolute bottom-4 left-4 z-10 flex h-12 items-center gap-1 rounded-full border border-gray-300 bg-white pr-3 pl-4 text-black shadow-lg focus-within:ring-2 focus-within:ring-primary dark:border-gray-600 dark:bg-gray-800 dark:text-white">
					<span class="tabular-nums" aria-hidden="true">{pages[index]?.page}/{pages[pages.length - 1]?.page}</span>
					<IconChevronUp class="h-5 w-5" aria-hidden="true" />
					<select
						aria-label="Pergi ke halaman"
						value={index}
						onchange={(e) => goToPage(Number(e.currentTarget.value))}
						class="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
					>
						{#each pages as c, i (i)}
							<option value={i} class="text-black">Halaman {c.page}</option>
						{/each}
					</select>
				</div>
			{/if}
			<FabZoom
				bind:isOpen={toolsOpen}
				class="absolute right-0 bottom-full z-10"
				onzoomin={() => (fontSize = Math.min(fontSize + 2, 28))}
				onzoomout={() => (fontSize = Math.max(fontSize - 2, 12))}
				onscrolltop={() => contentEl?.scrollTo({ top: 0, behavior: 'smooth' })}
			/>
		</div>
	{/if}
</div>
