<script lang="ts">
	import { page } from '$app/state';
	import IconHome from '~icons/mdi/home';
	import IconMusic from '~icons/mdi/music-note';
	import IconBook from '~icons/mdi/book-open-page-variant';
	import IconGrid from '~icons/mdi/view-grid';

	const items = [
		{ href: '/', label: 'Beranda', icon: IconHome, match: ['/'] },
		{ href: '/audio', label: 'Audio', icon: IconMusic, match: ['/audio', '/audio2'] },
		{ href: '/books', label: 'Buku', icon: IconBook, match: ['/books', '/book'] },
		{ href: '/lainnya', label: 'Lainnya', icon: IconGrid, match: ['/lainnya'] }
	];

	const path = $derived(page.url.pathname.replace(/\/+$/, '') || '/');
	const isActive = (match: string[]) =>
		match.some((m) => (m === '/' ? path === '/' : path === m || path.startsWith(`${m}/`)));
</script>

<nav class="pb-safe rounded-t-xl bg-white px-2 pt-2 shadow-[0_-1px_20px_rgba(0,0,0,0.15)] dark:bg-gray-800 dark:shadow-[0_-1px_20px_rgba(0,0,0,0.4)]">
	<div class="flex items-center justify-around pb-1">
		{#each items as item (item.href)}
			{@const active = isActive(item.match)}
			<a
				href={item.href}
				aria-current={active ? 'page' : undefined}
				class="group flex flex-col items-center px-3 py-1 {active
					? 'text-gold dark:text-yellow-400'
					: 'text-gray-600 hover:text-gold-ink dark:text-gray-400 dark:hover:text-yellow-400'}"
			>
				<item.icon class="h-6 w-6" />
				<span class="mt-1 text-base font-medium">{item.label}</span>
			</a>
		{/each}
	</div>
</nav>
