<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	// Pages of the Nuxt app not rebuilt yet (their APIs are not ported to Rust).
	import { page } from '$app/state';
	import ComingSoon from '#lib/components/ComingSoon.svelte';

	const titles: Record<string, string> = {
		'article-history': 'Riwayat Artikel',
		bookmark: 'Bookmark',
		chatbot: 'Chatbot',
		'ai-voice-guide': 'Panduan Suara AI',
		saldo: 'Saldo Deposit',
		'chat-faq-manager': 'Chat FAQ',
		'chat-admin-queue': 'Antrian Jawaban'
	};
	const title = $derived(titles[page.params.rest ?? ''] ?? 'Halaman ini');
</script>

<Seo {title} path={page.url.pathname} noindex />
<ComingSoon {title} back={() => history.back()} />
