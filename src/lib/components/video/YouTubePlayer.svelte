<script lang="ts">
	// YouTube player (privacy-enhanced host) driven by the IFrame API, so the page can seek it and
	// read the current time. Falls back to a plain embed if the API script cannot load.
	import { onDestroy, onMount } from 'svelte';
	import { loadYouTubeApi, type YTPlayer } from '#lib/youtube.js';

	let { youtubeId, start = 0, ontime }: { youtubeId: string; start?: number; ontime?: (seconds: number) => void } = $props();

	let host = $state<HTMLElement | null>(null);
	let player: YTPlayer | null = null;
	let ready = false;
	let pending: number | null = null;
	let fallback = $state(false);
	let timer: ReturnType<typeof setInterval> | undefined;

	onMount(async () => {
		try {
			const YT = await loadYouTubeApi();
			if (!host) return;
			// The API swaps the target element for an iframe, so give it a node Svelte does not own.
			const target = document.createElement('div');
			host.appendChild(target);
			player = new YT.Player(target, {
				host: 'https://www.youtube-nocookie.com',
				videoId: youtubeId,
				width: '100%',
				height: '100%',
				playerVars: { start: Math.floor(start), rel: 0, playsinline: 1, modestbranding: 1 },
				events: {
					onReady: () => {
						ready = true;
						if (pending !== null) seek(pending);
					}
				}
			});
			timer = setInterval(() => {
				if (ready && player) ontime?.(player.getCurrentTime());
			}, 500);
		} catch {
			fallback = true;
		}
	});

	onDestroy(() => {
		clearInterval(timer);
		player?.destroy();
	});

	export function seek(seconds: number) {
		if (fallback) {
			const iframe = document.getElementById('yt-fallback') as HTMLIFrameElement | null;
			if (iframe) iframe.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?start=${Math.floor(seconds)}&autoplay=1&rel=0`;
			return;
		}
		if (!ready || !player) {
			pending = seconds;
			return;
		}
		pending = null;
		player.seekTo(seconds, true);
		player.playVideo();
	}
</script>

<div class="aspect-video w-full bg-black">
	{#if fallback}
		<iframe
			id="yt-fallback"
			title="Video"
			src="https://www.youtube-nocookie.com/embed/{youtubeId}?start={Math.floor(start)}&rel=0"
			class="h-full w-full"
			allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
			allowfullscreen
		></iframe>
	{:else}
		<div bind:this={host} class="h-full w-full [&>iframe]:h-full [&>iframe]:w-full"></div>
	{/if}
</div>
