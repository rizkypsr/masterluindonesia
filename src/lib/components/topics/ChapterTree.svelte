<script lang="ts">
	// One node of a Topik 2 / Topik 3 chapter tree (Nuxt Topics2TreeNode): a parent folds open and
	// closed (open by default), a leaf links to its content page. Top-level parents can be shared.
	import Self from './ChapterTree.svelte';
	import type { CollectionChapter } from '#lib/api/topics.js';
	import IconDown from '~icons/mdi/chevron-down';
	import IconRight from '~icons/mdi/chevron-right';
	import IconShare from '~icons/mdi/share-variant';

	let {
		node,
		href,
		level = 0,
		query = '',
		onshare
	}: {
		node: CollectionChapter;
		href: (leaf: CollectionChapter) => string;
		level?: number;
		/** Active title filter: parents stay open while it is set. */
		query?: string;
		onshare?: (node: CollectionChapter) => void;
	} = $props();

	let open = $state(true);
	const children = $derived(node.children ?? []);
	const shown = $derived(open || !!query);
	const indent = $derived(`${16 + level * 16}px`);
</script>

{#if children.length}
	<div id={level === 0 ? `chapter-${node.id}` : undefined} class={level === 0 ? 'scroll-mt-2 border-b border-gray-200 dark:border-gray-800' : ''}>
		<div class="flex items-center pr-2">
			<button
				onclick={() => (open = !open)}
				aria-expanded={shown}
				class="flex min-h-12 flex-1 items-center gap-2 py-2 pr-2 text-left font-semibold text-black dark:text-white"
				style:padding-left={indent}
			>
				{#if shown}<IconDown class="h-5 w-5 shrink-0 text-gray-500" />{:else}<IconRight class="h-5 w-5 shrink-0 text-gray-500" />{/if}
				<span>{node.title}</span>
			</button>
			{#if level === 0 && onshare}
				<button aria-label="Bagikan {node.title}" onclick={() => onshare(node)} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
					<IconShare class="h-5 w-5 text-gray-600 dark:text-gray-300" />
				</button>
			{/if}
		</div>
		{#if shown}
			<div class={level === 0 ? 'pb-2' : ''}>
				{#each children as child (child.id)}
					<Self node={child} {href} level={level + 1} {query} />
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<a
		href={href(node)}
		class="flex min-h-12 items-center gap-3 py-2.5 pr-4 text-black hover:bg-gray-50 active:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800 {level === 0 ? 'border-b border-gray-200 dark:border-gray-800' : ''}"
		style:padding-left={level ? `${16 + level * 16 + 28}px` : indent}
	>
		<span class="flex-1">{node.title}</span>
		<IconRight class="h-5 w-5 shrink-0 text-gray-400" />
	</a>
{/if}
