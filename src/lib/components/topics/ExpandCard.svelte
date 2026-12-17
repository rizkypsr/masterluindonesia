<script lang="ts">
	// Expandable answer card of the Ensiklopedia pages (Topik 1 detail, Topik 3): the summary is a
	// button; open, the card turns gold and shows the text with its actions.
	import type { Snippet } from 'svelte';
	import IconUp from '~icons/mdi/chevron-up';
	import IconDown from '~icons/mdi/chevron-down';

	let {
		itemId,
		expanded,
		ontoggle,
		fontSize = 18,
		summary,
		trailing,
		children,
		actions
	}: {
		itemId: number;
		expanded: boolean;
		ontoggle: () => void;
		fontSize?: number;
		/** Title / preview, inside the toggle button. */
		summary: Snippet;
		/** Extra buttons next to the chevron (e.g. play). */
		trailing?: Snippet;
		/** The full text, shown when open. */
		children: Snippet;
		actions?: Snippet;
	} = $props();
</script>

<article
	data-item-id={itemId}
	class="scroll-mt-4 overflow-hidden rounded-xl ring-1 transition-colors {expanded
		? 'bg-[#c58b2c] ring-[#c58b2c] dark:bg-yellow-600 dark:ring-yellow-600'
		: 'bg-white ring-gray-200 dark:bg-gray-800 dark:ring-gray-700'}"
	style:font-size="{fontSize}px"
>
	<div class="flex items-start gap-1 p-1">
		<button
			onclick={ontoggle}
			aria-expanded={expanded}
			class="min-h-11 min-w-0 flex-1 rounded-lg px-2.5 py-2 text-left {expanded ? 'text-black' : 'text-black dark:text-white'}"
		>
			{@render summary()}
		</button>
		{@render trailing?.()}
		<button aria-label={expanded ? 'Tutup' : 'Buka'} onclick={ontoggle} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
			{#if expanded}<IconUp class="h-6 w-6 text-black" />{:else}<IconDown class="h-6 w-6 text-black dark:text-white" />{/if}
		</button>
	</div>
	<!-- The text is always in the page, collapsed as hidden="until-found": search engines index it from
	     the prerendered HTML, and the browser's find-in-page opens the card on a match (beforematch). -->
	<!-- The hidden wrapper has no box of its own: until-found keeps an element's padding and margin. -->
	<div hidden={expanded ? undefined : 'until-found'} {...{ onbeforematch: () => !expanded && ontoggle() }}>
		<div class="mx-3 mb-3 rounded-lg bg-white p-4 dark:bg-gray-800">
			<div class="leading-relaxed whitespace-pre-line text-black dark:text-white">{@render children()}</div>
			{#if expanded && actions}
				<div class="mt-3 flex flex-wrap items-center gap-1 border-t border-gray-200 pt-2 text-[15px] dark:border-gray-600">
					{@render actions()}
				</div>
			{/if}
		</div>
	</div>
</article>
