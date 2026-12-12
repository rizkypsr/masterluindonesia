<script lang="ts">
	// Question categories as a tree (port of the Nuxt ChatCategoryGrid). Parents expand, only leaves
	// are picked; a leaf with a description gets an info toggle. Depth is unlimited.
	import { SvelteSet } from 'svelte/reactivity';
	import type { ChatCategory } from '#lib/api/chat.js';
	import IconChevron from '~icons/mdi/chevron-down';
	import IconInfo from '~icons/mdi/information-outline';
	import IconLoading from '~icons/mdi/loading';
	import IconCheck from '~icons/mdi/check';
	import Self from './CategoryTree.svelte';
	import RichText from '#lib/components/RichText.svelte';

	let {
		categories,
		selectedId = null,
		loading = false,
		onselect,
		depth = 0,
		expanded = new SvelteSet<number>(),
		info = new SvelteSet<number>()
	}: {
		categories: ChatCategory[];
		selectedId?: number | null;
		loading?: boolean;
		onselect: (cat: ChatCategory) => void;
		depth?: number;
		expanded?: SvelteSet<number>;
		info?: SvelteSet<number>;
	} = $props();

	function pathTo(list: ChatCategory[], id: number): number[] | null {
		for (const n of list) {
			if (n.id === id) return [n.id];
			const below = n.children?.length ? pathTo(n.children, id) : null;
			if (below) return [n.id, ...below];
		}
		return null;
	}
	// Open the branches above the current choice (e.g. a conversation from the history).
	$effect(() => {
		if (depth !== 0 || selectedId == null) return;
		for (const id of (pathTo(categories, selectedId) ?? []).slice(0, -1)) expanded.add(id);
	});

	const toggle = (set: SvelteSet<number>, id: number) => (set.has(id) ? set.delete(id) : set.add(id));
</script>

{#if loading && depth === 0}
	<div class="flex justify-center py-6"><IconLoading class="h-6 w-6 animate-spin text-gray-500" /></div>
{:else if !categories.length && depth === 0}
	<p class="py-6 text-center text-gray-500 dark:text-gray-400">Kategori belum tersedia.</p>
{:else}
	<ul class={depth ? 'border-l border-gray-200 pl-3 dark:border-gray-700' : ''}>
		{#each categories as c (c.id)}
			{@const parent = !!c.children?.length}
			{@const open = expanded.has(c.id)}
			{@const chosen = selectedId === c.id}
			<li>
				<div class="flex items-start gap-1 rounded-lg {chosen ? 'bg-primary/15 dark:bg-yellow-500/15' : ''}">
					<button
						type="button"
						aria-expanded={parent ? open : undefined}
						aria-pressed={parent ? undefined : chosen}
						onclick={() => (parent ? toggle(expanded, c.id) : onselect(c))}
						class="flex min-h-12 flex-1 items-center gap-2 rounded-lg px-2 py-2.5 text-left text-xl leading-snug text-black hover:bg-gray-100 dark:text-white dark:hover:bg-gray-800 {parent ? 'font-medium' : ''}"
					>
						<span class="min-w-0 flex-1 break-words">{c.name}</span>
						{#if parent}
							<IconChevron class="h-5 w-5 shrink-0 text-gray-500 transition-transform {open ? 'rotate-180' : ''}" />
						{:else if chosen}
							<IconCheck class="h-5 w-5 shrink-0 text-gold-ink dark:text-yellow-400" />
						{/if}
					</button>
					{#if c.description}
						<button
							type="button"
							aria-label="Info {c.name}"
							aria-expanded={info.has(c.id)}
							onclick={() => toggle(info, c.id)}
							class="flex h-12 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 hover:text-gold-ink dark:text-gray-400 dark:hover:text-yellow-400"
						>
							<IconInfo class="h-5 w-5" />
						</button>
					{/if}
				</div>
				{#if c.description && info.has(c.id)}
					<!-- Admin-written HTML: sanitised by the Rust API, and again by RichText's allowlist. -->
					<div class="px-2 pb-2 text-base text-gray-600 dark:text-gray-400"><RichText html={c.description} /></div>
				{/if}
				{#if parent && open}
					<Self categories={c.children} {selectedId} {onselect} depth={depth + 1} {expanded} {info} />
				{/if}
			</li>
		{/each}
	</ul>
{/if}
