<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	// Pages of the Nuxt app not rebuilt yet (their APIs are not ported to Rust).
	import { page } from '$app/state';
	import ComingSoon from '#lib/components/ComingSoon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { goBack } from '#lib/stores/nav.svelte.js';

	const titles: Record<string, string> = {
		bookmark: 'Bookmark',
		chatbot: 'Chatbot',
		'ai-voice-guide': 'Panduan Suara AI',
		saldo: 'Saldo Deposit',
		'chat-faq-manager': 'Chat FAQ',
		'chat-admin-queue': 'Antrian Jawaban',
		search: 'Pencarian'
	};
	// Pages linked from the Beranda tabs (Paritta, Edukasi, Tentang), by first path segment.
	const sections: Record<string, string> = { paritta: 'Paritta', edukasi: 'Edukasi', tentang: 'Tentang' };
	const rest = $derived(page.params.rest ?? '');
	const title = $derived(titles[rest] ?? (rest.includes('/') ? sections[rest.split('/')[0]] : undefined));
</script>

{#if title}
	<Seo {title} path={page.url.pathname} />
	<ComingSoon {title} back={() => history.back()} />
{:else}
	<!-- Any other address: not a page of the old app either. -->
	<Seo title="Halaman tidak ditemukan" path={page.url.pathname} noindex />
	<div class="flex h-full flex-col bg-gray-50 dark:bg-gray-900">
		<PageHeader title="Halaman tidak ditemukan" back={() => goBack('/')} />
		<div class="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
			<p class="text-lg text-gray-500 dark:text-gray-400">Halaman yang kamu buka tidak ada.</p>
			<a href="/" class="rounded-full bg-primary px-4 py-2 font-medium text-black">Ke Beranda</a>
		</div>
	</div>
{/if}
