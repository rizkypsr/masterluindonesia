<script lang="ts" module>
	// Read-only renderer for admin-authored HTML (the topup payment instructions). The server already
	// sanitizes it; this is the second layer the Nuxt app got from Tiptap's schema: the markup is rebuilt
	// from an allowlist of the nodes a Tiptap document can hold, so nothing else can run.
	const TAGS = new Set(['p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'mark', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'img']);
	const DROP = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'math', 'head', 'title']);
	const TEXT_BLOCKS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
	const SAFE_URL = /^(https?:|mailto:|tel:)/i;

	function copy(from: Node, to: Node, doc: Document) {
		for (const child of Array.from(from.childNodes)) {
			if (child.nodeType === Node.TEXT_NODE) {
				to.appendChild(doc.createTextNode(child.textContent ?? ''));
				continue;
			}
			if (child.nodeType !== Node.ELEMENT_NODE) continue;
			const el = child as Element;
			const tag = el.tagName.toLowerCase();
			if (DROP.has(tag)) continue;
			if (!TAGS.has(tag)) {
				copy(el, to, doc); // unwrap: keep the text, drop the tag
				continue;
			}
			const out = doc.createElement(tag);
			if (tag === 'a') {
				const href = el.getAttribute('href')?.trim();
				if (href && SAFE_URL.test(href)) out.setAttribute('href', href);
				out.setAttribute('target', '_blank');
				out.setAttribute('rel', 'noopener noreferrer nofollow');
			} else if (tag === 'img') {
				const src = el.getAttribute('src')?.trim();
				if (!src || !/^https?:/i.test(src)) continue;
				out.setAttribute('src', src);
				out.setAttribute('alt', el.getAttribute('alt') ?? '');
				out.setAttribute('loading', 'lazy');
				out.setAttribute('decoding', 'async');
			}
			copy(el, out, doc);
			// ProseMirror keeps an empty paragraph one line tall (a trailing <br>): admins use them as spacers.
			if (TEXT_BLOCKS.has(tag) && !out.textContent && !out.querySelector('br, img')) out.appendChild(doc.createElement('br'));
			to.appendChild(out);
		}
	}

	export function cleanHtml(html: string): string {
		const doc = new DOMParser().parseFromString(html, 'text/html');
		const box = doc.createElement('div');
		copy(doc.body, box, doc);
		return box.innerHTML;
	}
</script>

<script lang="ts">
	let { html, fallbackText }: { html: string; fallbackText?: string } = $props();
	const clean = $derived(html ? cleanHtml(html) : '');
</script>

{#if clean}
	<div class="rich-text">{@html clean}</div>
{:else if fallbackText}
	<p class="whitespace-pre-wrap">{fallbackText}</p>
{/if}

<style>
	.rich-text > :global(*) {
		margin: 0 0 0.5rem;
	}
	.rich-text > :global(*:last-child) {
		margin-bottom: 0;
	}
	.rich-text :global(:is(h1, h2, h3, h4, h5, h6)) {
		font-weight: 600;
		line-height: 1.3;
	}
	.rich-text :global(h1) {
		font-size: 1.25em;
	}
	.rich-text :global(h2) {
		font-size: 1.15em;
	}
	.rich-text :global(:is(h3, h4, h5, h6)) {
		font-size: 1.05em;
	}
	.rich-text :global(:is(ul, ol)) {
		padding-left: 1.25rem;
	}
	.rich-text :global(ul) {
		list-style: disc;
	}
	.rich-text :global(ol) {
		list-style: decimal;
	}
	.rich-text :global(li) {
		margin: 0.15rem 0;
	}
	.rich-text :global(li > p) {
		margin: 0;
	}
	.rich-text :global(strong) {
		font-weight: 600;
	}
	.rich-text :global(a) {
		color: var(--color-primary, #c09637);
		text-decoration: underline;
		word-break: break-word;
	}
	.rich-text :global(blockquote) {
		border-left: 3px solid var(--color-primary, #c09637);
		padding: 0.25rem 0.75rem;
		background: rgba(192, 150, 55, 0.08);
		border-radius: 0.375rem;
	}
	.rich-text :global(code) {
		background: rgba(0, 0, 0, 0.06);
		padding: 0.1rem 0.3rem;
		border-radius: 0.25rem;
		font-size: 0.9em;
	}
	.rich-text :global(pre) {
		background: rgba(0, 0, 0, 0.06);
		padding: 0.6rem 0.75rem;
		border-radius: 0.5rem;
		overflow-x: auto;
	}
	.rich-text :global(pre code) {
		background: transparent;
		padding: 0;
	}
	.rich-text :global(img) {
		max-width: 100%;
		height: auto;
		border-radius: 0.5rem;
	}
	.rich-text :global(hr) {
		border-top: 1px solid rgba(0, 0, 0, 0.12);
	}
	:global(.dark) .rich-text :global(:is(code, pre)) {
		background: rgba(255, 255, 255, 0.08);
	}
	:global(.dark) .rich-text :global(hr) {
		border-top-color: rgba(255, 255, 255, 0.15);
	}
</style>
