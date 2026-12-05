<script lang="ts">
	// Port of the Nuxt ChapterItem: a chapter with children is a bold heading, a leaf opens the reader;
	// children are indented 16px per level.
	import Self from './ChapterItem.svelte';
	import type { SubChapter } from '#lib/api/books.js';

	let { chapter, fontSize, level }: { chapter: SubChapter; fontSize: number; level: number } = $props();
	const hasChildren = $derived(chapter.have_child === 1 && !!chapter.sub?.length);
</script>

<div>
	{#if hasChildren}
		<div class="border-b border-gray-400 py-3 dark:border-gray-600" style:margin-left="{level * 16}px">
			<span class="font-bold text-black dark:text-white" style:font-size="{fontSize}px">{chapter.title}</span>
		</div>
	{:else}
		<a
			href="/book/{chapter.id}?chapter={encodeURIComponent(chapter.title)}"
			class="group block hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-gray-800 dark:active:bg-gray-700"
		>
			<div class="border-b border-gray-400 py-3 dark:border-gray-600" style:margin-left="{level * 16}px">
				<span class="text-black transition-colors group-hover:text-primary group-active:text-primary dark:text-white dark:group-hover:text-yellow-400" style:font-size="{fontSize}px">
					{chapter.title}
				</span>
			</div>
		</a>
	{/if}
	{#each chapter.sub ?? [] as sub (sub.id)}
		<Self chapter={sub} {fontSize} level={level + 1} />
	{/each}
</div>
