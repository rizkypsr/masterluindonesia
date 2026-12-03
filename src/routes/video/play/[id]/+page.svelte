<script lang="ts">
	import { page } from '$app/state';
	import VideoPlayerView from '#lib/components/video/VideoPlayerView.svelte';
</script>

<VideoPlayerView videoId={page.params.id ?? ''} variant="main" />
