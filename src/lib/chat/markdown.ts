// Small Markdown renderer for chat answers. Everything is HTML-escaped first, so text from the
// model or an admin (which may contain `<img onerror=...>`) can only ever show as text; only the
// tags written here are produced. Links keep http(s), mailto and same-site targets.
//
// Covers what the answers use: headings, **bold**, *italic*, `code`, ``` blocks, > quotes,
// - / * / 1. lists, [links](url), ~~strike~~, horizontal rules, line breaks.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function safeHref(raw: string): string | null {
	// `raw` is already escaped; undo &amp; for the check, keep the escaped form for output.
	const url = raw.replace(/&amp;/g, '&').replace(/[\u0000-\u001F\u007F\s]+/g, '');
	// Same-site paths only: browsers read "/\host" like "//host", another site.
	if (/^(https?:|mailto:)/i.test(url) || /^\/(?![/\\])/.test(url) || url.startsWith('#')) return esc(url);
	return null;
}

/** Inline formatting of one already-escaped line. */
function inline(s: string): string {
	const codes: string[] = [];
	s = s.replace(/`([^`]+)`/g, (_, c: string) => `\u0000${codes.push(`<code>${c}</code>`) - 1}\u0000`);
	s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, href: string) => {
		const h = safeHref(href);
		if (!h) return label;
		const external = /^(https?:|mailto:)/i.test(h);
		return external ? `<a href="${h}" target="_blank" rel="noopener noreferrer nofollow">${label}</a>` : `<a href="${h}">${label}</a>`;
	});
	s = s
		.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
		.replace(/__(.+?)__/g, '<strong>$1</strong>')
		.replace(/(^|[^*\w])\*(?!\s)(.+?)(?<!\s)\*(?!\*)/g, '$1<em>$2</em>')
		.replace(/(^|[^_\w])_(?!\s)(.+?)(?<!\s)_(?!\w)/g, '$1<em>$2</em>')
		.replace(/~~(.+?)~~/g, '<del>$1</del>');
	return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]);
}

export function renderChatMarkdown(text: string): string {
	const lines = esc(text.replace(/\r\n?/g, '\n')).split('\n');
	const out: string[] = [];
	let para: string[] = [];
	let list: { tag: 'ul' | 'ol'; items: string[] } | null = null;
	let quote: string[] = [];

	const flushPara = () => {
		if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`);
		para = [];
	};
	const flushList = () => {
		if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`);
		list = null;
	};
	const flushQuote = () => {
		if (quote.length) out.push(`<blockquote>${renderChatMarkdownEscaped(quote)}</blockquote>`);
		quote = [];
	};
	const flushAll = () => {
		flushPara();
		flushList();
		flushQuote();
	};

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (/^\s*```/.test(line)) {
			flushAll();
			const code: string[] = [];
			while (++i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i]);
			out.push(`<pre><code>${code.join('\n')}</code></pre>`);
			continue;
		}
		const q = /^\s*&gt;\s?(.*)$/.exec(line);
		if (q) {
			flushPara();
			flushList();
			quote.push(q[1]);
			continue;
		}
		flushQuote();
		if (!line.trim()) {
			flushPara();
			flushList();
			continue;
		}
		const h = /^\s*(#{1,6})\s+(.*)$/.exec(line);
		if (h) {
			flushAll();
			const n = Math.min(h[1].length + 2, 6); // # → h3: answers live inside a bubble
			out.push(`<h${n}>${inline(h[2])}</h${n}>`);
			continue;
		}
		if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
			flushAll();
			out.push('<hr>');
			continue;
		}
		const li = /^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/.exec(line);
		if (li) {
			flushPara();
			const tag = li[2] ? 'ol' : 'ul';
			if (!list || list.tag !== tag) {
				flushList();
				list = { tag, items: [] };
			}
			list.items.push(li[3]);
			continue;
		}
		if (list && /^\s{2,}\S/.test(line)) {
			// Continuation of the last list item.
			list.items[list.items.length - 1] += `<br>${line.trim()}`;
			continue;
		}
		flushList();
		para.push(line);
	}
	flushAll();
	return out.join('');
}

/** Lines that are already escaped (inside a quote). */
function renderChatMarkdownEscaped(lines: string[]): string {
	const unescaped = lines.join('\n').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
	return renderChatMarkdown(unescaped);
}

/** WhatsApp formatting for "Salin": *bold*, links as "text (url)", "- " lists. */
export function toWhatsAppText(text: string): string {
	return text
		.replace(/\*\*(.+?)\*\*/g, '*$1*')
		.replace(/__(.+?)__/g, '*$1*')
		.replace(/^#{1,6}\s+(.*)$/gm, '*$1*')
		.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1 ($2)')
		.replace(/~~(.+?)~~/g, '~$1~')
		.replace(/`{1,3}([^`]+)`{1,3}/g, '$1')
		.replace(/^\s*[*+]\s+/gm, '- ')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}
