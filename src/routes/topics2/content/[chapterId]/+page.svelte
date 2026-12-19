<script lang="ts">
	// Port of the Nuxt pages/topics2/content/[chapterId].vue: a Topik 2 chapter in the shared paged reader.
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import ChapterReader, { type ReaderChapter } from '#lib/components/reader/ChapterReader.svelte';
	import { fetchTopic2Contents } from '#lib/api/topics.js';

	const chapterId = $derived(page.params.chapterId ?? '');
	let chapterTitle = $state(page.url.searchParams.get('title') ?? page.url.searchParams.get('chapter') ?? '');

	async function load(id: string): Promise<ReaderChapter> {
		const data = await fetchTopic2Contents(id);
		chapterTitle = data.chapter_title || chapterTitle || 'Topik';
		return { pages: data.contents, title: chapterTitle, name: chapterTitle, videoCategoryId: data.video_category_id, images: data.images };
	}
</script>

<Seo title={chapterTitle || 'Topik'} path="/topics2/content/{chapterId}" description={chapterTitle ? `Baca "${chapterTitle}" di Master Lu Indonesia.` : ''} />

<ChapterReader
	{chapterId}
	{load}
	backTo="/topics2"
	bookmarkType={5}
	bookmarkDraft={(p, c) => ({ type: 5, title: c.title || 'Topik 2', topic2Link: { contentId: Number(chapterId), page: p } })}
/>
