<script lang="ts" generics="T extends { label: string }">
	// Nuxt UI UAccordion look: one open item at a time, chevron on the right.
	import type { Snippet } from 'svelte';
	import IconChevron from '~icons/mdi/chevron-down';

	let {
		items,
		body,
		triggerClass = '',
		labelClass = '',
		bodyClass = 'pb-3.5 text-sm'
	}: {
		items: T[];
		body: Snippet<[T]>;
		triggerClass?: string;
		labelClass?: string;
		/** Wrapper of the open item's content ('' = Nuxt UI `#content` slot, no padding). */
		bodyClass?: string;
	} = $props();

	let open = $state<number | null>(null);
	// Nuxt UI merges classes (tailwind-merge): a size in triggerClass replaces the default text-sm.
	const size = $derived(/(^|\s)text-(xs|sm|base|lg|[2-9]?xl)(\s|$)/.test(triggerClass) ? '' : 'text-sm');
</script>

<div class="w-full">
	{#each items as item, i (i)}
		<div class="border-b border-gray-200 last:border-b-0 dark:border-gray-800">
			<h3 class="flex">
				<button
					onclick={() => (open = open === i ? null : i)}
					aria-expanded={open === i}
					class="group flex min-w-0 flex-1 items-center gap-1.5 py-3.5 font-medium {size} {triggerClass}"
				>
					<span class="text-start break-words {labelClass}">{item.label}</span>
					<IconChevron class="ms-auto size-5 shrink-0 transition-transform duration-200 {open === i ? 'rotate-180' : ''}" />
				</button>
			</h3>
			{#if open === i}
				<div class={bodyClass}>{@render body(item)}</div>
			{/if}
		</div>
	{/each}
</div>
