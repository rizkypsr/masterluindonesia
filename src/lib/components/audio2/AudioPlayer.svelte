<script lang="ts">
	// The Audio player at the bottom of the Audio pages (root layout). Two-row mini player by default;
	// the chevron opens the big player (the earlier full controls). It sits in the page flow, so the
	// content above always ends where it starts.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { formatTime, player } from '#lib/stores/player.svelte.js';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { bookmarks } from '#lib/stores/bookmark.svelte.js';
	import IconStar from '~icons/mdi/star';
	import IconStarOutline from '~icons/mdi/star-outline';
	import IconPlay from '~icons/mdi/play';
	import IconPause from '~icons/mdi/pause';
	import IconBack10 from '~icons/mdi/rewind-10';
	import IconFwd10 from '~icons/mdi/fast-forward-10';
	import IconChevronUp from '~icons/mdi/chevron-up';
	import IconMinus from '~icons/mdi/minus';
	import IconClose from '~icons/mdi/close';
	import IconShare from '~icons/mdi/share-variant-outline';
	import IconRewind from '~icons/mdi/rewind';
	import IconForward from '~icons/mdi/fast-forward';

	const progress = $derived(player.total ? Math.min(100, (player.currentTime / player.total) * 100) : 0);
	const onEpisodePage = $derived.by(() => {
		const ep = player.episode;
		if (!ep) return false;
		return ep.href ? `${page.url.pathname}${page.url.search}` === ep.href : page.url.pathname === `/audio2/${ep.id}`;
	});

	// Bookmark the Audio episode (big player), like the old site.
	const canBookmark = $derived(player.episode?.categoryId != null && !player.episode?.href);
	const isBookmarked = $derived(!!player.episode && bookmarks.isAudio2Bookmarked(player.episode.id));
	$effect(() => {
		if (canBookmark && auth.isAuthenticated) bookmarks.fetchByType(2);
	});
	function addBookmark() {
		const ep = player.episode;
		if (!ep || ep.categoryId == null) return;
		bookmarks.open({ type: 2, title: ep.title, audioLink: { audioId: ep.id, audio_category_id: ep.categoryId, source: 'audio2' } });
	}

	function onScrub(e: Event) {
		player.seek(Number((e.currentTarget as HTMLInputElement).value), player.isPlaying);
	}

	const iconBtn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-700';
</script>

<audio
	bind:this={player.el}
	preload="metadata"
	ontimeupdate={() => player.el && (player.currentTime = player.el.currentTime)}
	onloadedmetadata={() => player.onLoadedMetadata()}
	onplay={() => (player.isPlaying = true)}
	onpause={() => (player.isPlaying = false)}
	onended={() => (player.isPlaying = false)}
	onerror={() => player.onError()}
></audio>

{#snippet slider(times: boolean)}
	<div class="relative flex h-11 min-w-0 flex-1 items-center">
		<input
			type="range"
			aria-label="Posisi audio"
			aria-valuetext="{formatTime(player.currentTime)} dari {formatTime(player.total)}"
			min="0"
			max={player.total || 0}
			step="1"
			value={player.currentTime}
			oninput={onScrub}
			class="audio-slider w-full"
			style:--fill="{progress}%"
		/>
		{#if times}
			<div class="pointer-events-none absolute inset-x-0 -bottom-0.5 flex justify-between text-[11.5px] text-gray-500 tabular-nums dark:text-gray-400">
				<span>{formatTime(player.currentTime)}</span>
				<span>-{formatTime(Math.max(0, player.total - player.currentTime))}</span>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet playButton(size: string)}
	<button
		aria-label={player.isPlaying ? 'Jeda' : 'Putar'}
		onclick={() => player.toggle()}
		class="flex {size} shrink-0 items-center justify-center rounded-full bg-primary text-black dark:bg-yellow-500"
	>
		{#if player.isPlaying}<IconPause class="h-6 w-6" />{:else}<IconPlay class="h-6 w-6" />{/if}
	</button>
{/snippet}

{#if player.episode}
	{@const ep = player.episode}
	<div class="pb-safe relative z-20 shrink-0 bg-white shadow-[0_-4px_18px_rgba(0,0,0,0.1)] dark:bg-gray-800 dark:shadow-[0_-6px_18px_rgba(0,0,0,0.35)]">
		{#if !player.expanded}
			<!-- Mini player: title, then back 10 / play / forward 10 / position -->
			<div class="pt-1 pr-1.5 pb-2 pl-4">
				<div class="flex items-center">
					{#if onEpisodePage}
						<p class="min-w-0 flex-1 truncate text-[15px] font-medium text-black dark:text-white">{ep.title}</p>
					{:else}
						<a href={ep.href ?? `/audio2/${ep.id}`} class="min-w-0 flex-1 truncate text-[15px] font-medium text-black dark:text-white">{ep.title}</a>
					{/if}
					<button aria-label="Buka pemutar besar" class={iconBtn} onclick={() => (player.expanded = true)}>
						<IconChevronUp class="h-6 w-6" />
					</button>
				</div>
				<div class="flex items-center gap-0.5 pr-2.5">
					<button aria-label="Mundur 10 detik" class={iconBtn} onclick={() => player.skip(-10)}><IconBack10 class="h-7 w-7" /></button>
					{@render playButton('h-[46px] w-[46px]')}
					<button aria-label="Maju 10 detik" class={iconBtn} onclick={() => player.skip(10)}><IconFwd10 class="h-7 w-7" /></button>
					<div class="ml-2 flex min-w-0 flex-1">{@render slider(true)}</div>
				</div>
			</div>
		{:else}
			<!-- Big player -->
			<div class="p-4">
				<div class="mb-1 flex items-center gap-2">
					{#if onEpisodePage}
						<p class="line-clamp-1 flex-1 text-lg font-medium text-black dark:text-white">{ep.title}</p>
					{:else}
						<a href={ep.href ?? `/audio2/${ep.id}`} class="line-clamp-1 flex-1 text-lg font-medium text-black dark:text-white">{ep.title}</a>
					{/if}
					<button aria-label="Tutup pemutar" class={iconBtn} onclick={() => player.close()}>
						<IconClose class="h-5 w-5 text-gray-500 dark:text-gray-400" />
					</button>
				</div>
				<div class="mb-2 flex items-center gap-2">
					{@render slider(false)}
					<span class="w-24 text-right text-xs text-gray-500 tabular-nums dark:text-gray-400">
						{formatTime(player.currentTime)}/{formatTime(player.total)}
					</span>
				</div>
				<div class="flex items-center justify-between">
					<div class="flex items-center">
						{#if canBookmark}
							<button aria-label={isBookmarked ? 'Sudah di-bookmark' : 'Bookmark'} aria-pressed={isBookmarked} class={iconBtn} onclick={addBookmark}>
								{#if isBookmarked}<IconStar class="h-6 w-6 text-yellow-500" />{:else}<IconStarOutline class="h-6 w-6 text-gray-600 dark:text-gray-400" />{/if}
							</button>
						{/if}
						<button aria-label="Bagikan" class={iconBtn} onclick={() => player.share()}>
							<IconShare class="h-6 w-6 text-gray-600 dark:text-gray-400" />
						</button>
					</div>
					<div class="flex items-center gap-2">
						<button aria-label="Mundur 10 detik" class={iconBtn} onclick={() => player.skip(-10)}><IconRewind class="h-6 w-6" /></button>
						{@render playButton('h-12 w-12')}
						<button aria-label="Maju 10 detik" class={iconBtn} onclick={() => player.skip(10)}><IconForward class="h-6 w-6" /></button>
					</div>
					<button aria-label="Perkecil pemutar" class={iconBtn} onclick={() => (player.expanded = false)}>
						<IconMinus class="h-6 w-6 text-gray-600 dark:text-gray-400" />
					</button>
				</div>
			</div>
		{/if}
	</div>
{/if}

<style>
	.audio-slider {
		-webkit-appearance: none;
		appearance: none;
		height: 44px;
		background: transparent;
		cursor: pointer;
		--track: var(--color-gray-300);
		--thumb: var(--color-primary);
	}
	:global(.dark) .audio-slider {
		--track: var(--color-gray-600);
		--thumb: var(--color-yellow-500);
	}
	.audio-slider::-webkit-slider-runnable-track {
		height: 4px;
		border-radius: 2px;
		background: linear-gradient(to right, var(--thumb) var(--fill), var(--track) var(--fill));
	}
	.audio-slider::-moz-range-track {
		height: 4px;
		border-radius: 2px;
		background: linear-gradient(to right, var(--thumb) var(--fill), var(--track) var(--fill));
	}
	.audio-slider::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 16px;
		height: 16px;
		margin-top: -6px;
		border: 0;
		border-radius: 50%;
		background: var(--thumb);
	}
	.audio-slider::-moz-range-thumb {
		width: 16px;
		height: 16px;
		border: 0;
		border-radius: 50%;
		background: var(--thumb);
	}
	.audio-slider:focus-visible {
		outline: 2px solid var(--thumb);
		outline-offset: 2px;
	}
</style>
