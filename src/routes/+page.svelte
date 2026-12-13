<script lang="ts" module>
	// Last tab, kept while the user visits other pages (Nuxt kept each tab alive with <KeepAlive>).
	let lastTab = 'terbaru';
	// Its scroll offset too, restored when the user comes back (KeepAlive kept the scrolled tab).
	let lastScroll = 0;
	// False only while the prerendered page is being hydrated: the first render must then match its HTML.
	let mounted = false;
</script>

<script lang="ts">
	// Beranda, as the Nuxt index.vue: yellow header with search, then the tab bar.
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import TabTerbaru from '#lib/components/home/TabTerbaru.svelte';
	import TabParitta from '#lib/components/home/TabParitta.svelte';
	import TabUnduh from '#lib/components/home/TabUnduh.svelte';
	import TabEdukasi from '#lib/components/home/TabEdukasi.svelte';
	import TabTentang from '#lib/components/home/TabTentang.svelte';
	import TabContact from '#lib/components/home/TabContact.svelte';
	import IconSearch from '~icons/mdi/magnify';
	import { homeJsonLd } from '#lib/seo.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tabs = [
		{ id: 'terbaru', label: 'Terbaru', component: TabTerbaru },
		{ id: 'paritta', label: 'Paritta', component: TabParitta },
		{ id: 'unduh', label: 'Unduh', component: TabUnduh },
		{ id: 'edukasi', label: 'Edukasi', component: TabEdukasi },
		{ id: 'tentang', label: 'Tentang', component: TabTentang },
		{ id: 'contact', label: 'Contact', component: TabContact }
	];

	// ?tab= is read in the browser only (a prerendered page has no query string).
	const tabFromUrl = () => {
		const t = page.url.searchParams.get('tab');
		return tabs.some((x) => x.id === t) ? t! : lastTab;
	};
	let active = $state(mounted ? tabFromUrl() : lastTab);
	let keyword = $state('');
	let tabBar = $state<HTMLDivElement>();
	let content = $state<HTMLDivElement>();
	const tabEls = $state<HTMLButtonElement[]>([]);
	const Active = $derived(tabs.find((t) => t.id === active)!.component);

	// Scroll the tab bar so the chosen tab sits second from the left (Nuxt scrollTabToPreferredPosition).
	function scrollTabIntoView(index: number, smooth = true) {
		const tab = tabEls[index];
		if (!tabBar || !tab) return;
		const max = tabBar.scrollWidth - tabBar.clientWidth;
		const left = Math.min(Math.max(0, tab.offsetLeft - tab.offsetWidth - 8), max);
		tabBar.scrollTo({ left, behavior: smooth ? 'smooth' : 'instant' });
	}

	async function select(id: string, index: number) {
		if (active !== id) content?.scrollTo({ top: 0 });
		active = lastTab = id;
		await tick();
		scrollTabIntoView(index);
	}

	onMount(() => {
		if (!mounted) {
			mounted = true;
			active = tabFromUrl();
		}
		scrollTabIntoView(tabs.findIndex((t) => t.id === active), false);
		if (active === lastTab && lastScroll) requestAnimationFrame(() => content?.scrollTo({ top: lastScroll }));
		else lastScroll = 0;
		lastTab = active;
	});

	function search(e: SubmitEvent) {
		e.preventDefault();
		const q = keyword.trim();
		if (q) goto(`/search?q=${encodeURIComponent(q)}`);
	}
</script>

<Seo
	title="Master Lu Indonesia | Audio, Video, dan Buku Xin Ling Fa Men"
	description="Master Lu Indonesia: audio tanya jawab dan Shuohua Master Lu Jun Hong dengan transkrip bahasa Indonesia, video bersubtitle, buku, dan paritta Xin Ling Fa Men (XLFM)."
	path="/"
	jsonLd={homeJsonLd()}
/>

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<div class="shrink-0 bg-linear-to-r from-yellow-400 via-yellow-300 to-yellow-500 px-4 pt-6 pb-4 shadow-md dark:from-gray-800 dark:via-gray-700 dark:to-gray-800">
		<h1 class="text-xl font-bold text-black dark:text-white">Master Lu Indonesia</h1>
		<p class="mb-2 text-black dark:text-white">Apa yang ingin kamu pelajari?</p>
		<form onsubmit={search} role="search" class="flex items-center rounded-lg bg-white px-4 py-3 dark:bg-gray-700">
			<IconSearch class="mr-2 h-5 w-5 text-black dark:text-gray-300" />
			<input
				bind:value={keyword}
				type="search"
				enterkeyhint="search"
				placeholder="Keyword"
				aria-label="Cari"
				class="flex-1 bg-transparent text-gray-600 outline-none placeholder:text-gray-400 dark:text-white dark:placeholder:text-gray-500"
			/>
		</form>
	</div>

	<div class="shrink-0 bg-white shadow-md dark:bg-gray-800">
		<div bind:this={tabBar} role="tablist" class="scrollbar-hide relative flex overflow-x-auto">
			{#each tabs as tab, i (tab.id)}
				<button
					bind:this={tabEls[i]}
					role="tab"
					aria-selected={active === tab.id}
					onclick={() => select(tab.id, i)}
					class="relative shrink-0 px-4 py-3 text-lg font-medium whitespace-nowrap transition-colors {active === tab.id ? 'text-black dark:text-white' : 'text-gray-500 dark:text-gray-400'}"
				>
					{tab.label}
					{#if active === tab.id}
						<span class="absolute right-4 bottom-0 left-4 h-0.5 rounded-full bg-black dark:bg-white"></span>
					{/if}
				</button>
			{/each}
		</div>
	</div>

	<div bind:this={content} onscroll={() => (lastScroll = content!.scrollTop)} role="tabpanel" class="flex-1 overflow-y-auto">
		{#key active}
			{#if active === 'terbaru'}
				<TabTerbaru initial={data.home} />
			{:else}
				<Active />
			{/if}
		{/key}
	</div>
</div>
