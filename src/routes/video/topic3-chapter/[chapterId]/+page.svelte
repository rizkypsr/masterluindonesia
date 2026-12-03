<script lang="ts">
	import { page } from '$app/state';
	import ChapterVideos from '#lib/components/video/ChapterVideos.svelte';
</script>

<ChapterVideos type="topic3" chapterId={page.params.chapterId ?? ''} />
