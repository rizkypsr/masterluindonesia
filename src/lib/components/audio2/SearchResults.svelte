<script lang="ts">
	// Scoped search results (category / timeline year / one episode), from #lib/api/search.js.
	// Simplified card: expand (legacy rows carry the full text; v2 rows only a snippet) + open.
	import type { SearchItem } from '#lib/types/search.js';
	import { audio2FormatDate, audio2SearchResultHref, highlightHtml, highlightText } from '#lib/utils/audio2.js';
	import IconChevronUp from '~icons/mdi/chevron-up';
	import IconChevronDown from '~icons/mdi/chevron-down';
	import IconOpen from '~icons/mdi/arrow-right';
	import IconSpinner from '~icons/svg-spinners/ring-resize';

	let {
		items,
		keyword,
		loading,
		failed = false,
		hint = '',
		onretry
	}: { items: SearchItem[]; keyword: string; loading: boolean; failed?: boolean; hint?: string; onretry?: () => void } = $props();

	let open = $state(new Set<string>());
	const key = (i: SearchItem) => `${i.type}-${i.header_id}-${i.id}-${i.timestamp || ''}`;
	function toggle(k: string) {
		const next = new Set(open);
		if (next.has(k)) next.delete(k);
		else next.add(k);
		open = next;
	}
	const meta = (i: SearchItem) =>
		[i.category?.title ?? i.audio2?.category.title, audio2FormatDate(i.aired_on), i.caller_label, [i.code, i.timestamp_formatted].filter(Boolean).join(' ')]
			.filter(Boolean)
			.join(' · ');
</script>

{#if loading}
	<div class="flex justify-center py-8"><IconSpinner class="h-8 w-8 text-gray-500 dark:text-gray-400" /></div>
{:else if failed}
	<div class="py-8 text-center" role="alert">
		<p class="font-medium text-black dark:text-white">Pencarian gagal</p>
		{#if hint}<p class="mx-auto mt-1 max-w-xs text-sm text-gray-500 dark:text-gray-400">{hint}</p>{/if}
		{#if onretry}<button onclick={onretry} class="mt-3 min-h-11 rounded-full bg-primary px-5 py-2 font-medium text-black">Coba lagi</button>{/if}
	</div>
{:else if items.length > 0}
	<div class="space-y-3">
		{#each items as item (key(item))}
			{@const k = key(item)}
			{@const href = audio2SearchResultHref(item)}
			{@const expandable = !!item.full_detail && item.full_detail !== item.detail}
			<article class="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
				<button
					class="flex w-full items-start gap-2 text-left"
					onclick={() => expandable && toggle(k)}
					aria-expanded={expandable ? open.has(k) : undefined}
					disabled={!expandable}
				>
					<div class="min-w-0 flex-1">
						<p class="font-semibold text-black dark:text-white">{@html highlightText(item.title, keyword)}</p>
						{#if meta(item)}<p class="text-sm text-gray-500 dark:text-gray-400">{meta(item)}</p>{/if}
						{#if item.segment_title_plain}
							<p class="mt-1 text-gray-700 dark:text-gray-300">[{@html highlightText(item.segment_title_plain, keyword)}]</p>
						{/if}
					</div>
					{#if expandable}
						{#if open.has(k)}<IconChevronUp class="mt-1 h-5 w-5 shrink-0 text-gray-500" />{:else}<IconChevronDown class="mt-1 h-5 w-5 shrink-0 text-gray-500" />{/if}
					{/if}
				</button>
				<div class="audio2-content mt-2 text-lg text-black dark:text-white {open.has(k) ? '' : 'line-clamp-3'}">
					{@html highlightHtml(open.has(k) ? item.full_detail || item.detail : item.detail, keyword)}
				</div>
				{#if href}
					<a {href} class="mt-3 inline-flex items-center gap-1 font-medium text-gold-ink hover:underline dark:text-yellow-400">
						Buka di episode <IconOpen class="h-4 w-4" />
					</a>
				{/if}
			</article>
		{/each}
	</div>
{:else}
	<div class="py-8 text-center">
		<p class="font-medium text-black dark:text-white">Tidak ada hasil untuk "{keyword}"</p>
		<p class="mx-auto mt-1 max-w-xs text-sm text-gray-500 dark:text-gray-400">Coba kata lain yang lebih umum, atau periksa ejaannya.</p>
	</div>
{/if}
