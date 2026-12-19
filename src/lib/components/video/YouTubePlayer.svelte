<script lang="ts">
	// YouTube player (privacy-enhanced host) driven by the IFrame API, so the page can seek it and
	// read the current time. Falls back to a plain embed if the API script cannot load.
	// Until the first play (or seek) it is only the video's thumbnail with a play button: the YouTube
	// iframe and its ~1 MB of script load on demand, which keeps the page fast (PageSpeed).
	import { onDestroy, tick } from 'svelte';
	import IconPlay from '~icons/mdi/play';
	import { loadYouTubeApi, type YTPlayer } from '#lib/youtube.js';

	let {
		youtubeId,
		start = 0,
		ontime,
		playing = $bindable(false),
		controllable = $bindable(true)
	}: {
		youtubeId: string;
		start?: number;
		ontime?: (seconds: number) => void;
		/** Read only: the video is playing. */
		playing?: boolean;
		/** Read only: `toggle` works (not with the plain embed, which has no API). */
		controllable?: boolean;
	} = $props();

	let host = $state<HTMLElement | null>(null);
	let player: YTPlayer | null = null;
	let ready = false;
	let pending: number | null = null;
	let fallback = $state(false);
	let timer: ReturnType<typeof setInterval> | undefined;
	let active = $state(false);

	/** Swap the thumbnail for the player and start playing at `at` seconds. */
	async function activate(at: number) {
		if (active) return;
		active = true;
		await tick();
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
				playerVars: { start: Math.floor(at), autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1 },
				events: {
					onReady: () => {
						ready = true;
						if (pending !== null) seek(pending);
						else player?.playVideo();
					},
					// 1 playing, 3 buffering
					onStateChange: (e: { data: number }) => (playing = e.data === 1 || e.data === 3)
				}
			});
			timer = setInterval(() => {
				if (ready && player) ontime?.(player.getCurrentTime());
			}, 500);
		} catch {
			fallbackStart = Math.floor(at);
			fallback = true;
			controllable = false;
		}
	}
	let fallbackStart = $state(0);

	onDestroy(() => {
		clearInterval(timer);
		player?.destroy();
	});

	/** Play or pause; the first call loads the player. */
	export function toggle() {
		if (!active) activate(start);
		else if (ready && player) {
			if (playing) player.pauseVideo();
			else player.playVideo();
		}
	}

	export function seek(seconds: number) {
		if (!active) {
			activate(seconds);
			return;
		}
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
			src="https://www.youtube-nocookie.com/embed/{youtubeId}?start={fallbackStart}&autoplay=1&rel=0"
			class="h-full w-full"
			allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
			allowfullscreen
		></iframe>
	{:else if !active}
		<button type="button" aria-label="Putar video" onclick={() => activate(start)} class="group relative block h-full w-full">
			<img
				src="https://i.ytimg.com/vi/{youtubeId}/hqdefault.jpg"
				alt=""
				width="480"
				height="360"
				fetchpriority="high"
				class="h-full w-full object-cover"
			/>
			<span class="absolute top-1/2 left-1/2 flex h-12 w-17 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-[#ff0000] text-white shadow-lg group-hover:bg-[#cc0000]">
				<IconPlay class="h-8 w-8" />
			</span>
		</button>
	{:else}
		<div bind:this={host} class="h-full w-full [&>iframe]:h-full [&>iframe]:w-full"></div>
	{/if}
</div>
