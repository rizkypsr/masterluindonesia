<script lang="ts">
	// Frame of the Tentang pages (Nuxt pages/tentang/*, layout "blank"): the whole page scrolls,
	// header included; back always opens the Tentang tab (Nuxt BackButton to=, also after
	// moving between pages with the menu), share, and the TentangMenu bottom sheet of links.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { goto } from '$app/navigation';
	import { shareLink } from '#lib/utils/share.js';
	import { focusTrap } from '#lib/actions.js';
	import IconBack from '~icons/mdi/arrow-left';
	import IconShare from '~icons/mdi/share-variant';
	import IconMenu from '~icons/mdi/menu';

	let {
		title,
		shareTitle,
		menu,
		children
	}: {
		/** Header text (Nuxt: "Pengenalan profil XLFM", "1. Membaca Paritta", …). */
		title: string;
		/** Title sent with the shared link ("… - Master Lu Indonesia"); also the page <title>. */
		shareTitle: string;
		menu: 'lima-pusaka' | 'tentang-main';
		children: Snippet;
	} = $props();

	const menus = {
		'lima-pusaka': [
			{ title: 'Membaca paritta', href: '/tentang/lima-pusaka/membaca-paritta' },
			{ title: 'Berikrar', href: '/tentang/lima-pusaka/berikrar' },
			{ title: 'Melepaskan makhluk hidup', href: '/tentang/lima-pusaka/melepaskan-makhluk-hidup' },
			{ title: 'Membaca Bai Hua Fo Fa', href: '/tentang/lima-pusaka/membaca-bai-hua-fo-fa' },
			{ title: 'Pertobatan Agung', href: '/tentang/lima-pusaka/pertobatan-agung' }
		],
		'tentang-main': [
			{ title: 'Xin Ling Fa Men', href: '/tentang/xin-ling-fa-men' },
			{ title: 'Master Lu Jun Hong', href: '/tentang/master-lu-jun-hong' }
		]
	};

	let menuOpen = $state(false);
	let scroller = $state<HTMLDivElement>();
	// Moving between pages of the menu keeps this component; start each page at the top.
	const path = $derived(page.url.pathname);
	$effect(() => {
		void path;
		scroller?.scrollTo({ top: 0 });
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<Seo title={shareTitle.replace(/ - Master Lu Indonesia$/, '')} path={page.url.pathname} />

<div bind:this={scroller} class="h-full overflow-y-auto">
	<div class="min-h-full bg-white dark:bg-gray-900">
		<div class="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
			<button aria-label="Kembali" onclick={() => goto('/?tab=tentang')} class="flex cursor-pointer items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconBack class="inline-block h-6 w-6 align-baseline text-black dark:text-white" />
			</button>
			<h1 class="flex-1 text-center text-sm text-gray-600 dark:text-gray-400">{title}</h1>
			<div class="flex items-center gap-2">
				<button onclick={() => shareLink(shareTitle)} aria-label="Bagikan" class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
					<IconShare class="inline-block h-5 w-5 align-baseline text-gray-700 dark:text-gray-300" />
				</button>
				<div>
					<button onclick={() => (menuOpen = true)} aria-label="Daftar menu" class="p-1">
						<IconMenu class="inline-block h-5 w-5 align-baseline text-gray-700 dark:text-gray-300" />
					</button>
				</div>
			</div>
		</div>
		{@render children()}
	</div>
</div>

{#if menuOpen}
	<div class="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-end">
		<button class="absolute inset-0 bg-gray-200/75 dark:bg-gray-800/75" aria-label="Tutup menu" onclick={() => (menuOpen = false)}></button>
		<div class="relative max-h-full overflow-y-auto bg-white p-4 shadow-lg ring ring-gray-200 dark:bg-gray-900 dark:ring-gray-800" role="dialog" aria-modal="true" aria-label="Daftar menu" tabindex="-1" use:focusTrap>
			<div class="mb-4 flex justify-center"><div class="h-1 w-12 rounded-full bg-gray-300 dark:bg-gray-600"></div></div>
			<h3 class="mb-4 text-lg font-bold text-gray-900 dark:text-white">DAFTAR MENU</h3>
			<div class="space-y-4">
				{#each menus[menu] as item (item.href)}
					<a href={item.href} onclick={() => (menuOpen = false)} class="block py-2 text-base text-gray-900 hover:text-yellow-600 dark:text-white dark:hover:text-yellow-400">{item.title}</a>
				{/each}
			</div>
		</div>
	</div>
{/if}
