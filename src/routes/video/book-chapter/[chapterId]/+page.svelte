<script lang="ts">
	import { page } from '$app/state';
	import ChapterVideos from '#lib/components/video/ChapterVideos.svelte';
</script>

<ChapterVideos type="book" chapterId={page.params.chapterId ?? ''} />
