<script lang="ts">
	// What this site is, at the end of the Terbaru tab. Static text and plain links, so it is in the
	// prerendered HTML: for search engines it is what says who "Master Lu Indonesia" is.
	const links = [
		{ href: '/audio', label: 'Audio dan transkrip' },
		{ href: '/video', label: 'Video bersubtitle' },
		{ href: '/books', label: 'Buku' },
		{ href: '/topics', label: 'Ensiklopedia tanya jawab' },
		{ href: '/tentang/master-lu-jun-hong', label: 'Siapa Master Lu Jun Hong' },
		{ href: '/tentang/xin-ling-fa-men', label: 'Apa itu Xin Ling Fa Men' }
	];
</script>

<section class="px-4 pt-2 pb-8" aria-labelledby="home-about">
	<h2 id="home-about" class="mb-2 text-[21px] font-semibold text-black dark:text-white">Tentang Master Lu Indonesia</h2>
	<p class="text-lg leading-relaxed text-gray-700 dark:text-gray-300">
		Master Lu Indonesia adalah situs berbahasa Indonesia untuk mempelajari Xin Ling Fa Men, ajaran Buddhis yang dibabarkan Master Lu Jun Hong. Di sini kamu bisa mendengarkan audio tanya jawab sambil membaca transkripnya, menonton video dengan subtitle, dan membaca buku serta panduan paritta.
	</p>
	<ul class="mt-3 divide-y divide-gray-200 dark:divide-gray-800">
		{#each links as l (l.href)}
			<li><a href={l.href} class="flex min-h-12 items-center text-lg font-medium text-[#8f6d1e] dark:text-yellow-400">{l.label}</a></li>
		{/each}
	</ul>
</section>
