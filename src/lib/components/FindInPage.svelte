<script lang="ts">
	// Port of the Nuxt FindInPage panel. Highlights with the CSS Custom Highlight API instead of
	// wrapping text in <mark> nodes, so the DOM Svelte renders is never touched.
	import { tick } from 'svelte';
	import IconUp from '~icons/mdi/chevron-up';
	import IconDown from '~icons/mdi/chevron-down';
	import IconClose from '~icons/mdi/close';

	let { isOpen = $bindable(false), targetSelector = 'body' }: { isOpen?: boolean; targetSelector?: string } = $props();

	let query = $state('');
	let ranges: Range[] = [];
	let total = $state(0);
	let current = $state(0);
	let input = $state<HTMLInputElement | null>(null);

	const supported = typeof CSS !== 'undefined' && 'highlights' in CSS;

	function clear() {
		if (!supported) return;
		CSS.highlights.delete('find-all');
		CSS.highlights.delete('find-current');
	}

	function paint(scroll = true) {
		if (!supported) return;
		clear();
		if (!ranges.length) return;
		CSS.highlights.set('find-all', new Highlight(...ranges));
		const r = ranges[current];
		CSS.highlights.set('find-current', new Highlight(r));
		if (scroll) r.startContainer.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	function search() {
		ranges = [];
		current = 0;
		const q = query.trim().toLowerCase();
		const root = document.querySelector(targetSelector);
		if (q && root) {
			const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
			for (let n = walker.nextNode(); n; n = walker.nextNode()) {
				const text = n.textContent?.toLowerCase() ?? '';
				for (let i = text.indexOf(q); i !== -1; i = text.indexOf(q, i + q.length)) {
					const r = new Range();
					r.setStart(n, i);
					r.setEnd(n, i + q.length);
					ranges.push(r);
				}
			}
		}
		total = ranges.length;
		paint();
	}

	const next = () => total && ((current = (current + 1) % total), paint());
	const prev = () => total && ((current = (current - 1 + total) % total), paint());

	function close() {
		isOpen = false;
		query = '';
		ranges = [];
		total = 0;
		clear();
	}

	$effect(() => {
		if (isOpen) tick().then(() => input?.focus());
	});
	$effect(() => () => clear());
</script>

{#if isOpen}
	<div class="fixed top-0 right-0 left-0 z-50 flex justify-center p-4">
		<div class="w-full max-w-md rounded-lg border border-gray-300 bg-white shadow-2xl dark:border-gray-600 dark:bg-gray-800">
			<div class="flex items-center gap-2 p-3">
				<input
					bind:this={input}
					bind:value={query}
					oninput={search}
					onkeydown={(e) => (e.key === 'Enter' ? next() : e.key === 'Escape' ? close() : null)}
					type="text"
					placeholder="Cari teks..."
					class="flex-1 rounded border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-black focus:ring-2 focus:ring-primary focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
				/>
				{#if query}
					<div class="flex items-center gap-2 text-sm whitespace-nowrap text-gray-600 dark:text-gray-400">
						{#if total > 0}<span>{current + 1}/{total}</span>{:else}<span class="text-xs">0</span>{/if}
					</div>
				{/if}
				<div class="flex items-center gap-1">
					<button onclick={prev} disabled={total === 0} title="Sebelumnya" class="rounded p-1.5 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-gray-700">
						<IconUp class="h-5 w-5 text-black dark:text-white" />
					</button>
					<button onclick={next} disabled={total === 0} title="Selanjutnya" class="rounded p-1.5 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-gray-700">
						<IconDown class="h-5 w-5 text-black dark:text-white" />
					</button>
				</div>
				<button onclick={close} title="Tutup" class="rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700">
					<IconClose class="h-5 w-5 text-black dark:text-white" />
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	:global(::highlight(find-all)) {
		background-color: #fde047;
		color: #000;
	}
	:global(::highlight(find-current)) {
		background-color: #f97316;
		color: #fff;
	}
</style>
