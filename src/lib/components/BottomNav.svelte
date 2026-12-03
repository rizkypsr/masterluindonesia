<script lang="ts">
	// Same layout as the Nuxt app: Beranda, Audio, [chatbot button], Video, Lainnya.
	import { page } from '$app/state';
	import IconHome from '~icons/mdi/home';
	import IconMusic from '~icons/mdi/music-note';
	import IconVideo from '~icons/mdi/play-box';
	import IconGrid from '~icons/mdi/view-grid';
	import IconRobot from '~icons/mdi/robot-happy';

	const left = [
		{ href: '/', label: 'Beranda', icon: IconHome, match: ['/'] },
		{ href: '/audio', label: 'Audio', icon: IconMusic, match: ['/audio', '/audio2'] }
	];
	const right = [
		{ href: '/video', label: 'Video', icon: IconVideo, match: ['/video'] },
		{ href: '/lainnya', label: 'Lainnya', icon: IconGrid, match: ['/lainnya'] }
	];

	const path = $derived(page.url.pathname.replace(/\/+$/, '') || '/');
	const cls = (active: boolean) =>
		active
			? 'text-[#c09637] dark:text-yellow-400'
			: 'text-secondary dark:text-gray-400 group-hover:text-primary dark:group-hover:text-yellow-400';
	const isActive = (match: string[]) =>
		match.some((m) => (m === '/' ? path === '/' : path === m || path.startsWith(`${m}/`)));
</script>

{#snippet item(it: (typeof left)[number])}
	{@const active = isActive(it.match)}
	<a
		href={it.href}
		aria-current={active ? 'page' : undefined}
		class="group flex flex-col items-center px-3 py-1"
	>
		<it.icon class="h-6 w-6 transition-colors {cls(active)}" />
		<span class="text-md mt-1 font-medium transition-colors {cls(active)}">{it.label}</span>
	</a>
{/snippet}

<div class="relative">
	<a
		href="/chatbot"
		aria-label="Chatbot"
		class="absolute -top-7 left-1/2 z-10 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-primary shadow-lg transition-transform hover:scale-105 dark:bg-yellow-500"
	>
		<IconRobot class="h-7 w-7 text-black" />
	</a>
	<nav class="pb-safe rounded-t-xl bg-white px-2 pt-2 shadow-[0_-1px_20px_rgba(0,0,0,0.15)] dark:bg-gray-800 dark:shadow-[0_-1px_20px_rgba(0,0,0,0.4)]">
		<div class="flex items-center justify-around pb-1">
			{#each left as it (it.href)}{@render item(it)}{/each}
			<div class="w-14" aria-hidden="true"></div>
			{#each right as it (it.href)}{@render item(it)}{/each}
		</div>
	</nav>
</div>
