<script lang="ts">
	// Episode rows of the Audio menu. The date box stands in for the play button: gold when the episode
	// has a transcript (its text can be read), gray when it is audio only.
	import { goto } from '$app/navigation';
	import type { Audio2Episode } from '#lib/types/audio2.js';
	import { audio2ShortDuration } from '#lib/utils/audio2.js';

	type ListEpisode = Audio2Episode & { category?: { id: number; title: string } };

	/** `categoryTitle`: the category of every row when the list is one category (rows carry no category). */
	let { episodes, categoryTitle = '' }: { episodes: ListEpisode[]; categoryTitle?: string } = $props();

	const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
	const dayBox = (iso: string | null) => {
		const [, m, d] = (iso ?? '').split('-').map(Number);
		return d && m ? { day: String(d), month: MONTHS_SHORT[m - 1] ?? '' } : { day: '–', month: '' };
	};
	const rowMeta = (ep: ListEpisode) =>
		[ep.category?.title ?? categoryTitle, ep.segment_count > 0 ? `${ep.segment_count} segmen` : ''].filter(Boolean).join(' · ');

	// A real link (crawlers find the episode page); a plain tap opens it and starts playing.
	function open(e: MouseEvent, id: number) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
		e.preventDefault();
		goto(`/audio2/${id}`, { state: { autoplay: true } });
	}
</script>

<ul>
	{#each episodes as ep (ep.id)}
		{@const date = dayBox(ep.aired_on)}
		{@const text = ep.segment_count > 0}
		<li class="border-t border-gray-200 first:border-t-0 dark:border-gray-800">
			<a href="/audio2/{ep.id}" onclick={(e) => open(e, ep.id)} class="flex min-h-16 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800">
				<span
					class="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[10px] leading-none {text
						? 'bg-[#c58b2c] text-black'
						: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-white'}"
					title={text ? 'Ada transkrip' : 'Audio saja'}
				>
					<span class="text-[17px] font-bold">{date.day}</span>
					{#if date.month}<span class="mt-0.5 text-[11px] {text ? 'text-black/70' : 'text-gray-500 dark:text-gray-400'}">{date.month}</span>{/if}
				</span>
				<span class="min-w-0 flex-1">
					<span class="line-clamp-2 block text-base font-medium break-words text-black dark:text-white">{ep.title}</span>
					{#if rowMeta(ep)}<span class="mt-0.5 block truncate text-[13.5px] text-gray-500 dark:text-gray-400">{rowMeta(ep)}</span>{/if}
				</span>
				<span class="shrink-0 text-sm text-gray-600 tabular-nums dark:text-gray-300">{audio2ShortDuration(ep.duration)}</span>
			</a>
		</li>
	{/each}
</ul>
