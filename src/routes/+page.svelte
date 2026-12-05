<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import IconMusic from '~icons/mdi/music-note';
	import IconVideo from '~icons/mdi/youtube';
	import IconBook from '~icons/mdi/book-open-page-variant';
	import IconBookmark from '~icons/mdi/bookmark-multiple';

	const menus = [
		{ href: '/audio', label: 'Audio', desc: 'Per timeline dan per kategori, dengan transkrip', icon: IconMusic, ready: true },
		{ href: '/video', label: 'Video', desc: 'Ceramah dan seminar Dharma, dengan subtitle', icon: IconVideo, ready: true },
		{ href: '/books', label: 'Buku', desc: 'Baca buku Master Lu, dengan pencarian dan suara', icon: IconBook, ready: true },
		{ href: '/public-bookmarks', label: 'Bookmark Publik', desc: 'Segera hadir', icon: IconBookmark, ready: false }
	];
</script>

<Seo title="Master Lu Indonesia" description="Audio tanya jawab dan Shuohua Master Lu beserta transkripnya dalam bahasa Indonesia, buku, dan materi belajar Xin Ling Fa Men." path="/" />

<div class="flex h-full flex-col bg-gray-50 dark:bg-gray-900">
	<PageHeader title="Master Lu Indonesia" />
	<div class="flex-1 space-y-3 overflow-y-auto p-4">
		{#each menus as m (m.href)}
			<a
				href={m.href}
				class="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 transition-colors hover:bg-gray-50 dark:bg-gray-800 dark:ring-white/10 dark:hover:bg-gray-700"
			>
				<div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl {m.ready ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'}">
					<m.icon class="h-7 w-7 {m.ready ? 'text-black' : 'text-gray-500 dark:text-gray-400'}" />
				</div>
				<div class="min-w-0">
					<p class="text-lg font-semibold text-black dark:text-white">{m.label}</p>
					<p class="text-sm text-gray-500 dark:text-gray-400">{m.desc}</p>
				</div>
			</a>
		{/each}
	</div>
</div>
