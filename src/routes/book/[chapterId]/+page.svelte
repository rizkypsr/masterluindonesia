<script lang="ts">
	// Port of the Nuxt pages/book/[chapterId].vue: one chapter of a book in the shared paged reader.
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import ChapterReader, { type ReaderChapter } from '#lib/components/reader/ChapterReader.svelte';
	import { saveBookChapterHistory } from '#lib/api/history.js';
	import { fetchBook, fetchChapterContents, type Book, type ChapterContents } from '#lib/api/books.js';
	import { ApiError } from '#lib/api/client.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const chapterId = $derived(page.params.chapterId ?? '');

	// From the load (prerendered): titles for the first render, before the reader's own load.
	// svelte-ignore state_referenced_locally
	let chapterTitle = $state(data.chapter?.chapter_title ?? '');
	// svelte-ignore state_referenced_locally
	let bookTitle = $state(data.chapter?.book_title ?? '');
	let bookId: number | null = null;
	// The chapter does not exist (deleted, or a wrong link): keep the page out of search results.
	let missing = $state(false);

	const toReader = (c: ChapterContents, title: string, name: string): ReaderChapter => ({
		pages: c.contents,
		title: title || name,
		name,
		videoCategoryId: c.video_category_id,
		videoHref: c.youtube_id ? `/book/${c.chapter_id}/video` : null,
		images: c.images
	});
	// svelte-ignore state_referenced_locally
	const initial = data.chapter ? toReader(data.chapter, chapterTitle, bookTitle) : null;

	async function load(id: string): Promise<ReaderChapter> {
		chapterTitle = page.url.searchParams.get('chapter') ?? '';
		bookTitle = '';
		bookId = null;
		missing = false;
		// The page's load already has this chapter (prerendered, or fetched on navigation).
		let loaded: ChapterContents;
		try {
			loaded = data.chapter && data.chapterId === id ? data.chapter : await fetchChapterContents(id);
		} catch (e) {
			if (e instanceof ApiError && e.status === 404) missing = true;
			throw e;
		}
		bookId = loaded.book_id ?? null;
		chapterTitle = loaded.chapter_title || chapterTitle;
		let book: Book | null = null;
		// The contents carry the book title; the book is fetched only when they do not.
		if (bookId && !loaded.book_title) {
			try {
				book = await fetchBook(bookId);
			} catch (e) {
				console.error('Failed to load book details', e);
			}
		}
		bookTitle = book?.title || loaded.book_title || '';
		const first = loaded.contents[0];
		if (bookTitle && first && bookId) saveBookChapterHistory(bookTitle, chapterTitle || `Page ${first.page}`, bookId, Number(id));
		return toReader(loaded, chapterTitle, bookTitle);
	}
</script>

<Seo
	title={chapterTitle && bookTitle ? `${chapterTitle} - ${bookTitle}` : chapterTitle || bookTitle || 'Buku'}
	path="/book/{chapterId}"
	noindex={missing}
	description={chapterTitle ? `Baca "${chapterTitle}"${bookTitle ? ` dari buku ${bookTitle}` : ''} di Master Lu Indonesia.` : ''}
/>

<ChapterReader
	{chapterId}
	{load}
	{initial}
	bookmarkType={3}
	bookmarkDraft={(p, c) => ({
		type: 3,
		title: c.name || c.title || 'Untitled',
		bookLink: { bookId: bookId as number, chapterId: Number(chapterId), page: p }
	})}
/>
