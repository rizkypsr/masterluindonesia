<script lang="ts">
	// A field that picks none ("Semua"), one or several values: a button like the app's selects that
	// opens a checkbox list under it. `value` is the chosen ids joined with commas (the URL / API form).
	import IconDown from '~icons/mdi/chevron-down';

	export interface MultiOption {
		id: number;
		title: string;
		/** Shown indented under the previous option (a sub-category). */
		sub?: boolean;
		/** A non-selectable heading line (e.g. the topic a group of categories belongs to). */
		heading?: boolean;
		/** Hits for this choice (search facets); undefined hides the count. */
		count?: number;
	}

	let {
		label,
		options,
		value = $bindable(''),
		onchange
	}: { label: string; options: MultiOption[]; value?: string; onchange?: () => void } = $props();

	let open = $state(false);
	let root = $state<HTMLElement | null>(null);
	const uid = $props.id();

	const chosen = $derived(value ? value.split(',') : []);
	const summary = $derived.by(() => {
		if (!chosen.length) return 'Semua';
		if (chosen.length === 1) return options.find((o) => String(o.id) === chosen[0])?.title.trim() ?? '1 dipilih';
		return `${chosen.length} dipilih`;
	});

	function set(ids: string[]) {
		value = ids.join(',');
		onchange?.();
	}
	const toggle = (id: string) => set(chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id]);

	function onwindow(e: PointerEvent | KeyboardEvent) {
		if (!open) return;
		if (e instanceof KeyboardEvent) {
			if (e.key === 'Escape') open = false;
		} else if (root && !root.contains(e.target as Node)) open = false;
	}
</script>

<svelte:window onpointerdown={onwindow} onkeydown={onwindow} />

<div bind:this={root} class="relative flex min-w-0 flex-1 items-center gap-2">
	<span id="{uid}-l" class="shrink-0 font-medium text-black dark:text-white">{label}</span>
	<button
		type="button"
		aria-labelledby="{uid}-l {uid}-v"
		aria-expanded={open}
		aria-controls="{uid}-list"
		onclick={() => (open = !open)}
		class="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-gray-300 bg-white pr-2 pl-3 text-left text-black focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-white"
	>
		<span id="{uid}-v" class="truncate">{summary}</span>
		<IconDown class="h-5 w-5 shrink-0 text-gray-500 transition-transform {open ? 'rotate-180' : ''}" />
	</button>

	{#if open}
		<div id="{uid}-list" role="group" aria-label={label} class="absolute top-full right-0 left-0 z-30 mt-1 max-h-[60vh] overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
			<label class="flex min-h-11 items-center gap-3 px-3 hover:bg-gray-50 dark:hover:bg-gray-700">
				<input type="checkbox" checked={!chosen.length} onchange={() => set([])} class="h-5 w-5 rounded border-gray-400 text-primary focus:ring-primary" />
				<span class="font-medium text-black dark:text-white">Semua</span>
			</label>
			{#each options as o (`${o.heading ? 'h' : 'o'}${o.id}`)}
				{#if o.heading}
					<p class="border-t border-gray-100 px-3 pt-2 pb-1 text-sm font-semibold text-gray-500 dark:border-gray-700 dark:text-gray-400">{o.title}</p>
				{:else}
					<label class="flex min-h-11 items-center gap-3 py-1.5 pr-3 hover:bg-gray-50 dark:hover:bg-gray-700 {o.sub ? 'pl-9' : 'pl-3'}">
						<input type="checkbox" checked={chosen.includes(String(o.id))} onchange={() => toggle(String(o.id))} class="h-5 w-5 shrink-0 rounded border-gray-400 text-primary focus:ring-primary" />
						<span class="text-black dark:text-white">{o.title}{#if o.count != null}<span class="ml-1 text-sm text-gray-500 dark:text-gray-400">({o.count.toLocaleString('id-ID')})</span>{/if}</span>
					</label>
				{/if}
			{/each}
		</div>
	{/if}
</div>
