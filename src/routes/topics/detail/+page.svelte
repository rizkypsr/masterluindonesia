<script lang="ts">
	// Old address of an Ensiklopedia answer page, /topics/detail?subId=<id> (links saved before the
	// pages moved to /topics/detail/<id>). The host answers it with a 301 (static/.htaccess); this page
	// covers in-app navigation and the dev server.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { topicDetailHref } from '#lib/api/topics.js';
	import Seo from '#lib/components/Seo.svelte';

	onMount(() => {
		const p = page.url.searchParams;
		const subId = p.get('subId');
		const to = subId && /^\d+$/.test(subId) ? topicDetailHref(subId, { title: p.get('title') ?? '', itemId: p.get('itemId') ?? '', q: p.get('q') ?? '' }) : '/topics';
		goto(to, { replaceState: true });
	});
</script>

<Seo title="Ensiklopedia" path="/topics" noindex />
