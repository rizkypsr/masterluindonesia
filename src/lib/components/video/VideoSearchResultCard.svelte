<script lang="ts">
	// Port of the Nuxt SearchResultCard for video rows: title, "sub-group • timestamp", arrow to the
	// clip; tapping the card expands it (gold) with the highlighted subtitle, Salin and Voice.
	import { ui } from '#lib/stores/ui.svelte.js';
	import type { VideoSearchItem } from '#lib/types/video.js';
	import IconArrow from '~icons/mdi/arrow-right';
	import IconCopy from '~icons/mdi/content-copy';
	import IconVoice from '~icons/mdi/account-voice';
	import IconStop from '~icons/mdi/stop';

	let {
		item,
		isExpanded,
		fontSize,
		isSpeaking,
		searchKeyword = '',
		ontoggle,
		onnavigate,
		onspeak
	}: {
		item: VideoSearchItem;
		isExpanded: boolean;
		fontSize: number;
		isSpeaking: boolean;
		searchKeyword?: string;
		ontoggle: () => void;
		onnavigate: () => void;
		onspeak: () => void;
	} = $props();

	const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

	/** Wrap the keyword in <mark> inside text nodes only (as the old card did). */
	function highlight(html: string) {
		const q = searchKeyword.trim();
		if (!q || typeof document === 'undefined') return html;
		const tpl = document.createElement('template');
		tpl.innerHTML = html;
		const re = new RegExp(`(${escapeRe(q)})`, 'gi');
		const walk = (node: Node) => {
			if (node.nodeType === Node.TEXT_NODE) {
				const text = node.textContent ?? '';
				if (text.toLowerCase().includes(q.toLowerCase())) {
					const span = document.createElement('span');
					span.innerHTML = text
						.replace(/&/g, '&amp;')
						.replace(/</g, '&lt;')
						.replace(/>/g, '&gt;')
						.replace(re, '<mark class="bg-yellow-300 dark:bg-yellow-600">$1</mark>');
					node.parentNode?.replaceChild(span, node);
				}
			} else if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName !== 'MARK') {
				Array.from(node.childNodes).forEach(walk);
			}
		};
		walk(tpl.content);
		return tpl.innerHTML;
	}

	const stripForCopy = (html: string) =>
		html
			.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<\/(p|div|h[1-6]|li)>/gi, '\n')
			.replace(/<[^>]*>/g, '')
			.replace(/&nbsp;/g, ' ')
			.replace(/&amp;/g, '&')
			.replace(/&lt;/g, '<')
			.replace(/&gt;/g, '>')
			.replace(/&quot;/g, '"')
			.replace(/\n{3,}/g, '\n\n')
			.trim();

	async function copy() {
		let text = item.title || '';
		const description = item.detail ? stripForCopy(item.detail) : '';
		if (description) text += (text ? '\n' : '') + description.replace(/\\n/g, '\n');
		const script = item.description_wa || '';
		if (script) {
			text +=
				(text ? '\n\n' : '') +
				script
					.replace(/\\n/g, '\n')
					.split('\n')
					.map((l) => l.trimStart())
					.join('\n')
					.replace(/(\*[^*]+:\*)\s*/g, '$1\n')
					.replace(/\n(\*[^*]+:\*)/g, '\n\n$1');
		}
		try {
			await navigator.clipboard.writeText(text);
			ui.toast('Berhasil disalin', 'success');
		} catch {
			ui.toast('Gagal menyalin', 'error');
		}
	}
</script>

<div class="overflow-hidden rounded-xl {isExpanded ? 'bg-[#c09637] dark:bg-yellow-600' : 'bg-white dark:bg-gray-800'}" style="font-size: {fontSize}px">
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="cursor-pointer p-4 {isExpanded ? 'bg-[#c09637] dark:bg-yellow-600' : 'bg-white dark:bg-gray-800'}" onclick={ontoggle}>
		<div class="flex items-center justify-between">
			<div class="flex-1">
				<h3 class="font-bold {isExpanded ? 'text-black' : 'text-black dark:text-white'}" style="font-size: {fontSize}px">{item.title}</h3>
				{#if item.sub_group_name || item.timestamp_formatted}
					<div class="mt-1 flex items-center gap-2 {isExpanded ? 'text-black/80' : 'text-gray-600 dark:text-gray-400'}" style="font-size: {fontSize - 2}px">
						{#if item.sub_group_name}<span>{item.sub_group_name}</span>{/if}
						{#if item.sub_group_name && item.timestamp_formatted}<span class="text-xs">•</span>{/if}
						{#if item.timestamp_formatted}<span>{item.timestamp_formatted}</span>{/if}
					</div>
				{/if}
			</div>
			<div class="flex shrink-0 items-center gap-1">
				<button
					aria-label="Buka video"
					class="p-2"
					onclick={(e) => {
						e.stopPropagation();
						onnavigate();
					}}
				>
					<IconArrow class="h-6 w-6 shrink-0 text-black dark:text-white" />
				</button>
			</div>
		</div>
	</div>

	{#if isExpanded}
		<div class="m-4 rounded-lg bg-white p-4 dark:bg-gray-800">
			<div class="mb-4 text-black dark:text-white" style="font-size: {fontSize}px">{@html highlight(item.full_detail)}</div>
			<div class="mt-3 flex items-center gap-4 border-t border-gray-200 pt-3 dark:border-gray-600">
				<button
					onclick={(e) => {
						e.stopPropagation();
						copy();
					}}
					class="flex items-center gap-1 text-sm text-gray-700 hover:font-bold dark:text-gray-300"
				>
					<IconCopy class="h-4 w-4" /><span>Salin</span>
				</button>
				<button
					onclick={(e) => {
						e.stopPropagation();
						onspeak();
					}}
					class="flex items-center gap-1 text-sm hover:font-bold {isSpeaking ? 'text-primary dark:text-yellow-400' : 'text-gray-700 dark:text-gray-300'}"
				>
					{#if isSpeaking}<IconStop class="h-4 w-4" />{:else}<IconVoice class="h-4 w-4" />{/if}
					<span>{isSpeaking ? 'Stop' : 'Voice'}</span>
				</button>
			</div>
		</div>
	{/if}
</div>
