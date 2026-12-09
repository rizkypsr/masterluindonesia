<script lang="ts">
	// Port of the Nuxt pages/book/[chapterId].vue: one chapter of a book in the shared paged reader.
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import ChapterReader, { type ReaderChapter } from '#lib/components/reader/ChapterReader.svelte';
	import { saveBookChapterHistory } from '#lib/api/history.js';
	import { fetchBook, fetchChapterContents, type Book } from '#lib/api/books.js';

	const chapterId = $derived(page.params.chapterId ?? '');

	let chapterTitle = $state('');
	let bookTitle = $state('');
	let bookId: number | null = null;

	async function load(id: string): Promise<ReaderChapter> {
		chapterTitle = page.url.searchParams.get('chapter') ?? '';
		bookTitle = '';
		bookId = null;
		const data = await fetchChapterContents(id);
		bookId = data.book_id ?? null;
		chapterTitle = data.chapter_title || chapterTitle;
		let book: Book | null = null;
		if (bookId) {
			try {
				book = await fetchBook(bookId);
			} catch (e) {
				console.error('Failed to load book details', e);
			}
		}
		bookTitle = book?.title || data.book_title || '';
		const first = data.contents[0];
		if (bookTitle && first && bookId) saveBookChapterHistory(bookTitle, chapterTitle || `Page ${first.page}`, bookId, Number(id));
		return { pages: data.contents, title: chapterTitle || bookTitle, name: bookTitle, videoCategoryId: data.video_category_id };
	}
</script>

<Seo
	title={chapterTitle || bookTitle || 'Buku'}
	path="/book/{chapterId}"
	description={chapterTitle ? `Baca "${chapterTitle}"${bookTitle ? ` dari buku ${bookTitle}` : ''} di Master Lu Indonesia.` : ''}
/>

<ChapterReader
	{chapterId}
	{load}
	bookmarkType={3}
	bookmarkDraft={(p, c) => ({
		type: 3,
		title: c.name || c.title || 'Untitled',
		bookLink: { bookId: bookId as number, chapterId: Number(chapterId), page: p }
	})}
/>
