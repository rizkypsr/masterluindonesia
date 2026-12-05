<script lang="ts">
	// Book rows of the Nuxt SearchResultCard: title + chapter (6 lines), tap to expand the page text
	// (keyword highlighted), Salin / Voice, arrow opens the reader at that page.
	import type { SearchItem } from '#lib/types/search.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { markTerm } from '#lib/utils/bookHtml.js';
	import { htmlToSpeech } from '#lib/utils/speech.js';
	import IconOpen from '~icons/mdi/arrow-right';
	import IconCopy from '~icons/mdi/content-copy';
	import IconVoice from '~icons/mdi/account-voice';
	import IconStop from '~icons/mdi/stop';

	let {
		item,
		expanded,
		fontSize,
		speaking,
		keyword,
		ontoggle,
		onnavigate,
		onspeak
	}: {
		item: SearchItem;
		expanded: boolean;
		fontSize: number;
		speaking: boolean;
		keyword: string;
		ontoggle: () => void;
		onnavigate: () => void;
		onspeak: () => void;
	} = $props();

	const formatScript = (s: string) =>
		s
			.replace(/\\n/g, '\n')
			.split('\n')
			.map((l) => l.trimStart())
			.join('\n')
			.replace(/(\*[^*]+:\*)\s*/g, '$1\n')
			.replace(/\n(\*[^*]+:\*)/g, '\n\n$1');

	async function copy() {
		let text = item.title || '';
		if (item.detail) text += (text ? '\n' : '') + item.detail.replace(/\\n/g, '\n');
		const script = item.description_wa || item.full_detail;
		if (script) text += (text ? '\n\n' : '') + formatScript(script);
		try {
			await navigator.clipboard.writeText(text);
			ui.toast('Berhasil disalin', 'success');
		} catch (e) {
			console.error('Failed to copy:', e);
			ui.toast('Gagal menyalin', 'error');
		}
	}
</script>

<div class="overflow-hidden rounded-xl {expanded ? 'bg-[#c09637] dark:bg-yellow-600' : 'bg-white dark:bg-gray-800'}" style:font-size="{fontSize}px">
	<div class="flex items-center justify-between p-4">
		<button type="button" class="min-w-0 flex-1 text-left" onclick={ontoggle} aria-expanded={expanded}>
			<h3 class="font-bold {expanded ? 'text-black' : 'text-black dark:text-white'}" style:font-size="{fontSize}px">{item.title}</h3>
			<p class="mt-1 line-clamp-6 {expanded ? 'text-black' : 'text-black dark:text-gray-300'}" style:font-size="{fontSize}px">{item.detail}</p>
		</button>
		<button type="button" aria-label="Buka halaman" onclick={onnavigate} class="shrink-0 p-2">
			<IconOpen class="h-6 w-6 text-black dark:text-white" />
		</button>
	</div>

	{#if expanded}
		<div class="m-4 rounded-lg bg-white p-4 dark:bg-gray-800">
			<div class="mb-4 whitespace-pre-wrap text-black dark:text-white" style:font-size="{fontSize}px">
				{@html markTerm(htmlToSpeech(item.full_detail), keyword, 'bg-yellow-300 dark:bg-yellow-600')}
			</div>
			<div class="mt-3 flex items-center gap-4 border-t border-gray-200 pt-3 dark:border-gray-600">
				<button type="button" onclick={copy} class="flex items-center gap-1 text-sm text-gray-700 hover:font-bold dark:text-gray-300">
					<IconCopy class="h-4 w-4" /><span>Salin</span>
				</button>
				<button type="button" onclick={onspeak} class="flex items-center gap-1 text-sm hover:font-bold {speaking ? 'text-primary dark:text-yellow-400' : 'text-gray-700 dark:text-gray-300'}">
					{#if speaking}<IconStop class="h-4 w-4" /><span>Stop</span>{:else}<IconVoice class="h-4 w-4" /><span>Voice</span>{/if}
				</button>
			</div>
		</div>
	{/if}
</div>
