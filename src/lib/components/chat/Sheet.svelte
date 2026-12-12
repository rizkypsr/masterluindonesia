<script lang="ts">
	// Bottom sheet over the chat page (category picker, group manager, move-to-group).
	import type { Snippet } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { focusTrap } from '#lib/actions.js';
	import IconClose from '~icons/mdi/close';

	let { title, onclose, children }: { title: string; onclose: () => void; children: Snippet } = $props();
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div class="absolute inset-0 z-50 flex items-end" transition:fade={{ duration: 150 }}>
	<button class="absolute inset-0 bg-black/40" aria-label="Tutup" onclick={onclose}></button>
	<div
		role="dialog"
		aria-modal="true"
		aria-label={title}
		tabindex="-1"
		use:focusTrap
		transition:fly={{ y: 300, duration: 200 }}
		class="relative flex max-h-[85%] w-full flex-col rounded-t-2xl bg-white pb-[calc(1rem+env(safe-area-inset-bottom))] dark:bg-gray-800"
	>
		<div class="flex shrink-0 items-center justify-between gap-2 pt-2 pr-2 pl-4">
			<h3 class="text-xl font-semibold text-black dark:text-white">{title}</h3>
			<button aria-label="Tutup" onclick={onclose} class="flex h-11 w-11 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
				<IconClose class="h-6 w-6" />
			</button>
		</div>
		<div class="min-h-0 overflow-y-auto px-4">{@render children()}</div>
	</div>
</div>
