<script lang="ts">
	// Same design as the Nuxt /video/{book,topic2,topic3}-chapter/[chapterId] pages, on the Rust
	// GET /api/video/chapter/{type}/{id}. The old API gave one video; this lists every card.
	import { goto } from '$app/navigation';
	import Seo from '#lib/components/Seo.svelte';
	import { fetchChapterVideos } from '#lib/api/video.js';
	import type { ChapterVideo } from '#lib/types/video.js';
	import IconBack from '~icons/mdi/arrow-left';
	import IconAlert from '~icons/mdi/alert-circle';
	import IconVideoOff from '~icons/mdi/video-off';
	import IconCalendar from '~icons/mdi/calendar';
	import IconPlay from '~icons/mdi/play';
	import IconOpen from '~icons/mdi/open-in-new';

	let { type, chapterId }: { type: 'book' | 'topic2' | 'topic3'; chapterId: string } = $props();

	let videos = $state<ChapterVideo[] | null>(null);
	let error = $state(false);

	async function load() {
		videos = null;
		error = false;
		try {
			videos = (await fetchChapterVideos(type, chapterId)).videos;
		} catch (e) {
			// An unknown chapter (404) is shown as "no video", like the old page.
			if (e instanceof Error && 'status' in e && (e as { status: number }).status === 404) videos = [];
			else error = true;
		}
	}
	$effect(() => {
		load();
	});

	const formatDate = (d: string) => {
		try {
			return new Date(d).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
		} catch {
			return d;
		}
	};

	function goBack() {
		if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back();
		else goto('/');
	}
</script>

<Seo title="Video" path="/video/{type}-chapter/{chapterId}" noindex />

<div class="flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
	<div class="flex shrink-0 items-center gap-3 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
		<button aria-label="Kembali" onclick={goBack} class="flex cursor-pointer items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
		<h1 class="text-lg font-semibold text-black dark:text-white">Video</h1>
	</div>

	<div class="flex-1 overflow-y-auto p-4">
		{#if error}
			<div class="py-8 text-center">
				<IconAlert class="mx-auto mb-4 h-12 w-12 text-red-500" />
				<p class="text-gray-600 dark:text-gray-400">Gagal memuat video</p>
				<button onclick={load} class="mt-4 rounded-lg bg-[#ffcb00] px-4 py-2 text-[#221b00]">Coba Lagi</button>
			</div>
		{:else if !videos}
			<div class="space-y-4">
				{#each [1, 2, 3] as i (i)}
					<div class="animate-pulse">
						<div class="mb-2 h-6 w-3/4 rounded bg-gray-200 dark:bg-gray-700"></div>
						<div class="h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-700"></div>
					</div>
				{/each}
			</div>
		{:else if videos.length === 0}
			<div class="py-8 text-center">
				<IconVideoOff class="mx-auto mb-4 h-12 w-12 text-gray-400" />
				<p class="text-gray-600 dark:text-gray-400">Tidak ada video untuk chapter ini</p>
			</div>
		{:else}
			<div class="space-y-4">
				{#each videos as video (video.id)}
					<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
						<h3 class="mb-2 text-lg font-semibold text-black dark:text-white">{video.title}</h3>
						{#if video.synopsis}
							<p class="mb-3 text-sm text-gray-600 dark:text-gray-400">{video.synopsis}</p>
						{/if}
						<div class="mb-3 flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
							{#if video.date}
								<span><IconCalendar class="mr-1 inline h-4 w-4" />{formatDate(video.date)}</span>
							{/if}
						</div>
						<div class="flex gap-2">
							<a
								href="/video/play/sub/{video.id}?title={encodeURIComponent(video.title ?? '')}"
								class="rounded-lg bg-[#ffcb00] px-4 py-2 font-medium text-[#221b00] transition-colors hover:bg-yellow-500"
							>
								<IconPlay class="mr-1 inline h-4 w-4" />Putar Video
							</a>
							{#if video.url}
								<a
									href={video.url}
									target="_blank"
									rel="noopener noreferrer"
									class="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
								>
									<IconOpen class="mr-1 inline h-4 w-4" />Buka Link
								</a>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
