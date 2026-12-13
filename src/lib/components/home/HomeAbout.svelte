<script lang="ts">
	// What this site is, at the end of the Terbaru tab. Static text and plain links, so it is in the
	// prerendered HTML: for search engines it is what says who "Master Lu Indonesia" is. Folded by
	// default (<details>: the text stays in the HTML, closed only for the eye).
	import IconChevron from '~icons/mdi/chevron-down';
	const links = [
		{ href: '/audio', label: 'Audio dan transkrip' },
		{ href: '/video', label: 'Video bersubtitle' },
		{ href: '/books', label: 'Buku' },
		{ href: '/topics', label: 'Ensiklopedia tanya jawab' },
		{ href: '/tentang/master-lu-jun-hong', label: 'Siapa Master Lu Jun Hong' },
		{ href: '/tentang/xin-ling-fa-men', label: 'Apa itu Xin Ling Fa Men' }
	];
</script>

<details class="group mx-4 mt-2 mb-8 border-t border-gray-200 dark:border-gray-800">
	<summary class="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 [&::-webkit-details-marker]:hidden">
		<h2 class="text-base font-semibold text-gray-700 dark:text-gray-300">Tentang Master Lu Indonesia</h2>
		<IconChevron class="h-6 w-6 shrink-0 text-gray-500 transition-transform group-open:rotate-180" aria-hidden="true" />
	</summary>
	<p class="text-lg leading-relaxed text-gray-700 dark:text-gray-300">
		Master Lu Indonesia adalah situs berbahasa Indonesia untuk mempelajari Xin Ling Fa Men, ajaran Buddhis yang dibabarkan Master Lu Jun Hong. Di sini kamu bisa mendengarkan audio tanya jawab sambil membaca transkripnya, menonton video dengan subtitle, dan membaca buku serta panduan paritta.
	</p>
	<ul class="mt-3 divide-y divide-gray-200 dark:divide-gray-800">
		{#each links as l (l.href)}
			<li><a href={l.href} class="flex min-h-12 items-center text-lg font-medium text-[#8f6d1e] dark:text-yellow-400">{l.label}</a></li>
		{/each}
	</ul>
</details>
