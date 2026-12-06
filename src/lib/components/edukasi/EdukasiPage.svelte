<script lang="ts">
	// Frame of the Edukasi pages (Nuxt pages/edukasi/*, layout "blank"): header with back, centred
	// title, share and an optional "Daftar Menu" bottom sheet that scrolls to a section.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { shareLink } from '#lib/utils/share.js';
	import { focusTrap } from '#lib/actions.js';
	import IconBack from '~icons/mdi/arrow-left';
	import IconShare from '~icons/mdi/share-variant';
	import IconMenu from '~icons/mdi/menu';

	let {
		title,
		shareTitle,
		description,
		menu = [],
		children
	}: {
		title: string;
		/** Title sent with the shared link (Nuxt "… - Master Lu Indonesia"). */
		shareTitle: string;
		description?: string;
		menu?: { id: string; title: string }[];
		children: Snippet;
	} = $props();

	let content = $state<HTMLDivElement>();
	let menuOpen = $state(false);

	function scrollToSection(id: string) {
		menuOpen = false;
		const el = document.getElementById(id);
		if (el && content) content.scrollTo({ top: el.offsetTop - content.offsetTop, behavior: 'smooth' });
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<Seo title={title} {description} path={page.url.pathname} />

<div class="flex h-full flex-col bg-white dark:bg-gray-900">
	<div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
		<button aria-label="Kembali" onclick={() => goBack('/?tab=edukasi')} class="flex items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
		<h1 class="flex-1 text-center text-lg text-gray-600 dark:text-gray-400">{title}</h1>
		<div class="flex items-center gap-2">
			<button onclick={() => shareLink(shareTitle)} aria-label="Bagikan" class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconShare class="h-5 w-5 text-gray-700 dark:text-gray-300" />
			</button>
			{#if menu.length}
				<button onclick={() => (menuOpen = true)} aria-label="Daftar menu" class="p-1">
					<IconMenu class="h-5 w-5 text-gray-700 dark:text-gray-300" />
				</button>
			{/if}
		</div>
	</div>

	<!-- relative: section offsetTop is measured from here -->
	<div bind:this={content} class="relative flex-1 overflow-y-auto px-4 py-6">
		{@render children()}
	</div>
</div>

{#if menuOpen}
	<div class="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-end">
		<button class="absolute inset-0 bg-gray-200/75 dark:bg-gray-800/75" aria-label="Tutup menu" onclick={() => (menuOpen = false)}></button>
		<div class="relative max-h-full overflow-y-auto bg-white p-4 shadow-lg ring ring-gray-200 dark:bg-gray-800 dark:ring-gray-700" role="dialog" aria-modal="true" aria-label="Daftar menu" tabindex="-1" use:focusTrap>
			<div class="mb-4 flex justify-center"><div class="h-1 w-12 rounded-full bg-gray-300 dark:bg-gray-600"></div></div>
			<h3 class="mb-4 text-lg font-bold text-gray-900 dark:text-white">DAFTAR MENU</h3>
			<div class="space-y-4">
				{#each menu as item (item.id)}
					<button onclick={() => scrollToSection(item.id)} class="block w-full py-2 text-left text-base text-gray-900 hover:text-yellow-600 dark:text-white dark:hover:text-yellow-400">{item.title}</button>
				{/each}
			</div>
		</div>
	</div>
{/if}
