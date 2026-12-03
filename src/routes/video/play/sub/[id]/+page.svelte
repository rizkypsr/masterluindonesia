<script lang="ts">
	// A clip (a part of a longer video): same API, the old app's simpler clip layout.
	import { page } from '$app/state';
	import VideoPlayerView from '#lib/components/video/VideoPlayerView.svelte';
</script>

<VideoPlayerView videoId={page.params.id ?? ''} variant="clip" />
