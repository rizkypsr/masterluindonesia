<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import ComingSoon from '#lib/components/ComingSoon.svelte';
</script>

<Seo title="Bookmark Publik" path="/public-bookmarks" noindex />
<ComingSoon title="Bookmark Publik" back={() => history.back()} />
