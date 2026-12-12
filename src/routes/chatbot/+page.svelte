<script lang="ts">
	// MasterLu AI chat, port of the Nuxt chatbot page onto the Rust chat API
	// (masterlu_api/docs/CHAT_API.md). A new conversation needs a category first; answers stream in;
	// "Chat dengan Admin" hands the conversation to a human, whose replies (and takeover / release)
	// come over the live stream. Chat text is rendered as text, answers through the escaping
	// Markdown renderer: never raw HTML.
	import { onMount, tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import {
		chatApi,
		errorBody,
		errorStatus,
		sendChat,
		type CategoryRef,
		type ChatCategory,
		type ChatMessageRecord,
		type ChatSource,
		type ConversationGroup,
		type ConversationListItem,
		type SuggestedCategory
	} from '#lib/api/chat.js';
	import { subscribeLive, type LiveMessage } from '#lib/chat/live.js';
	import { renderChatMarkdown, toWhatsAppText } from '#lib/chat/markdown.js';
	import { deposit, formatRp, type DepositBalance } from '#lib/deposit.js';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import Seo from '#lib/components/Seo.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import CategoryTree from '#lib/components/chat/CategoryTree.svelte';
	import Sheet from '#lib/components/chat/Sheet.svelte';
	import { fade, fly } from 'svelte/transition';
	import IconBack from '~icons/mdi/arrow-left';
	import IconRobot from '~icons/mdi/robot-happy';
	import IconTag from '~icons/mdi/tag';
	import IconTagOutline from '~icons/mdi/tag-outline';
	import IconNew from '~icons/mdi/square-edit-outline';
	import IconHistory from '~icons/mdi/history';
	import IconAdmin from '~icons/mdi/account-tie';
	import IconAdminCheck from '~icons/mdi/account-check';
	import IconGift from '~icons/mdi/gift-outline';
	import IconWallet from '~icons/mdi/wallet-outline';
	import IconWalletPlus from '~icons/mdi/wallet-plus-outline';
	import IconChevronRight from '~icons/mdi/chevron-right';
	import IconChevronDown from '~icons/mdi/chevron-down';
	import IconHeadset from '~icons/mdi/headset';
	import IconCopy from '~icons/mdi/content-copy';
	import IconCheck from '~icons/mdi/check';
	import IconAlert from '~icons/mdi/alert';
	import IconSend from '~icons/mdi/send';
	import IconStop from '~icons/mdi/stop';
	import IconClose from '~icons/mdi/close';
	import IconPlus from '~icons/mdi/plus';
	import IconLoading from '~icons/mdi/loading';
	import IconFolder from '~icons/mdi/folder-outline';
	import IconFolderCog from '~icons/mdi/folder-cog-outline';
	import IconFolderOff from '~icons/mdi/folder-off-outline';
	import IconFolderMove from '~icons/mdi/folder-move-outline';
	import IconMessage from '~icons/mdi/message-text-outline';
	import IconPencil from '~icons/mdi/pencil-outline';
	import IconTrash from '~icons/mdi/trash-can-outline';
	import IconClock from '~icons/mdi/clock-outline';
	import IconBook from '~icons/mdi/book-open-variant';
	import IconBulb from '~icons/mdi/lightbulb-on-outline';
	import IconQuestion from '~icons/mdi/comment-question-outline';
	import IconMusic from '~icons/mdi/music-note';
	import IconVideo from '~icons/mdi/play-box';

	interface Msg {
		/** Stable key for the list: the server id, or a local one while streaming. */
		key: string;
		id?: number;
		role: 'user' | 'assistant';
		text: string;
		books: ChatSource[];
		suggestions: SuggestedCategory[];
		adminReply: boolean;
		streaming?: boolean;
	}

	// ---------------- Conversation ----------------
	let conversationId = $state<number | undefined>();
	let category = $state<CategoryRef | null>(null);
	let messages = $state<Msg[]>([]);
	let input = $state('');
	let sending = $state(false);
	let controller: AbortController | null = null;
	/** Inline error under the messages, with the text to send again. */
	let failure = $state<{ message: string; retryText: string } | null>(null);
	let copiedKey = $state<string | null>(null);
	let localSeq = 0;

	// Live admin chat.
	let humanMode = $state(false);
	let requestingHuman = $state(false);
	/** Highest server message id seen: `after_id` for a reconnect. */
	let lastLiveId = 0;
	/** "Chat dengan Admin" is off until then (ms) after a 429. */
	let adminCooldownUntil = $state(0);
	let now = $state(Date.now());
	/** The conversation cap was hit (409): show how to make room. */
	let capReached = $state(false);

	// Categories (first-message gate).
	let categories = $state<ChatCategory[]>([]);
	let loadingCategories = $state(false);
	let pickerOpen = $state(false);
	let pendingMessage = $state('');

	// Balance.
	let balance = $state<DepositBalance | null>(null);
	let cheapMode = $state(false);
	const freeTier = $derived(balance?.free_tier ?? false);
	const freeLeft = $derived(balance?.free.remaining ?? 0);
	const outOfCredit = $derived(!freeTier && balance != null && freeLeft <= 0 && balance.balance_mrp <= 0);

	// History drawer.
	const PAGE_SIZE = 20;
	let drawerOpen = $state(false);
	let conversations = $state<ConversationListItem[]>([]);
	let conversationsTotal = $state(0);
	let conversationsPage = 1;
	let loadingList = $state(false);
	let loadingMore = $state(false);
	let groups = $state<ConversationGroup[]>([]);
	const collapsed = new SvelteSet<number>();
	let renamingId = $state<number | null>(null);
	let renameDraft = $state('');
	let savingTitle = $state(false);
	let groupManagerOpen = $state(false);
	let newGroupName = $state('');
	let creatingGroup = $state(false);
	let editingGroupId = $state<number | null>(null);
	let editingGroupName = $state('');
	let moving = $state<ConversationListItem | null>(null);
	let movingBusy = $state(false);

	// View.
	let scrollEl = $state<HTMLElement | null>(null);
	let inputEl = $state<HTMLTextAreaElement | null>(null);
	let fontSize = $state(18);
	let toolsOpen = $state(false);
	let showScrollBtn = $state(false);
	let nearBottom = true;

	const adminWait = $derived(Math.max(0, Math.ceil((adminCooldownUntil - now) / 1000)));
	const canSend = $derived(auth.isAuthenticated && !!input.trim() && !sending && (humanMode || !outOfCredit));
	const lastMsg = $derived(messages[messages.length - 1]);
	const showAdminCta = $derived(auth.isAuthenticated && !humanMode && !sending && lastMsg?.role === 'assistant');

	const sections = $derived.by(() => {
		const list = groups.map((group) => ({ group, items: [] as ConversationListItem[] }));
		const byId = new Map(list.map((s) => [s.group.id, s]));
		const ungrouped: ConversationListItem[] = [];
		for (const c of conversations) {
			const s = c.group ? byId.get(c.group.id) : undefined;
			if (s) s.items.push(c);
			else ungrouped.push(c);
		}
		return { list, ungrouped };
	});

	// ---------------- Helpers ----------------
	/** Admin mode: taken over live, or waiting for an admin (either way the AI does not answer). */
	const adminMode = (c: { human_mode?: boolean; awaiting_admin?: boolean }) => !!(c.human_mode || c.awaiting_admin);
	const fromRecord = (m: ChatMessageRecord | LiveMessage): Msg => ({
		key: `m${m.id}`,
		id: m.id,
		role: m.role,
		text: m.content,
		books: ('books' in m ? m.books : undefined) ?? [],
		suggestions: m.suggested_categories ?? [],
		adminReply: !!m.is_admin_reply
	});
	const maxId = (list: { id: number }[]) => list.reduce((a, m) => Math.max(a, m.id), 0);

	function linkFor(s: ChatSource): string | undefined {
		switch (s.content_type) {
			case 'book':
				return s.segment_id ? `/book/${s.segment_id}` : undefined;
			case 'video':
				return s.content_id ? `/video/play/${s.content_id}${s.title ? `?title=${encodeURIComponent(s.title)}` : ''}` : undefined;
			case 'topics2':
				return s.segment_id ? `/topics2/content/${s.segment_id}` : undefined;
			case 'topics3':
				return s.segment_id ? `/topics3/content/${s.segment_id}` : undefined;
			default:
				// The old Audio detail page is not part of this app yet.
				return undefined;
		}
	}
	const iconFor = { book: IconBook, topics2: IconBulb, topics3: IconQuestion, audio: IconMusic, video: IconVideo };

	function formatWait(s: number) {
		return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} menit` : `${s} detik`;
	}
	function formatDate(iso: string) {
		const d = new Date(iso);
		return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
	}

	// ---------------- Scrolling ----------------
	function updateScroll() {
		const el = scrollEl;
		if (!el) return;
		nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
		showScrollBtn = !nearBottom && el.scrollHeight > el.clientHeight + 80;
	}
	async function scrollToBottom(behavior: ScrollBehavior = 'auto') {
		await tick();
		scrollEl?.scrollTo({ top: scrollEl.scrollHeight, behavior });
		nearBottom = true;
		showScrollBtn = false;
	}
	// Follow new content only when already at the bottom (do not pull the reader away).
	$effect(() => {
		void messages.length;
		void lastMsg?.text;
		void failure;
		untrack(() => (nearBottom ? scrollToBottom() : updateScroll()));
	});

	function autoGrow() {
		if (!inputEl) return;
		inputEl.style.height = 'auto';
		inputEl.style.height = `${Math.min(inputEl.scrollHeight, 128)}px`;
	}

	// ---------------- Loading ----------------
	async function loadBalance() {
		if (!auth.isAuthenticated) return;
		try {
			balance = await deposit.balance();
		} catch {
			/* the bar just stays hidden */
		}
	}
	async function ensureCategories(force = false) {
		if (!auth.isAuthenticated || (categories.length && !force)) return;
		loadingCategories = true;
		try {
			categories = await chatApi.categories();
		} catch {
			/* keep what we have */
		} finally {
			loadingCategories = false;
		}
	}
	async function refreshConversations() {
		if (!auth.isAuthenticated) return;
		loadingList = true;
		try {
			const d = await chatApi.conversations(1, PAGE_SIZE);
			conversations = d.conversations ?? [];
			conversationsTotal = d.total ?? conversations.length;
			conversationsPage = 1;
		} catch {
			/* keep the list */
		} finally {
			loadingList = false;
		}
	}
	async function loadMoreConversations() {
		if (loadingList || loadingMore || conversations.length >= conversationsTotal) return;
		loadingMore = true;
		try {
			const d = await chatApi.conversations(conversationsPage + 1, PAGE_SIZE);
			const seen = new Set(conversations.map((c) => c.id));
			const incoming = d.conversations ?? [];
			conversations = [...conversations, ...incoming.filter((c) => !seen.has(c.id))];
			conversationsPage += 1;
			conversationsTotal = incoming.length ? (d.total ?? conversationsTotal) : conversations.length;
		} catch {
			/* try again on the next scroll */
		} finally {
			loadingMore = false;
		}
	}
	async function refreshGroups() {
		if (!auth.isAuthenticated) return;
		try {
			groups = await chatApi.groups();
		} catch {
			/* list renders ungrouped */
		}
	}

	// ---------------- Live channel ----------------
	function appendLive(msg: LiveMessage) {
		if (msg.id > lastLiveId) lastLiveId = msg.id;
		// In AI mode the user's message and the answer are already on screen from the stream; only an
		// admin's one-off reply arrives here alone. In live mode everything comes this way.
		if (!humanMode && !msg.is_admin_reply) return;
		if (messages.some((m) => m.id === msg.id)) return;
		messages.push(fromRecord(msg));
	}

	async function reload(convId: number) {
		const d = await chatApi.conversation(convId);
		if (conversationId !== convId) return d;
		messages = d.messages.map(fromRecord);
		lastLiveId = Math.max(lastLiveId, maxId(d.messages));
		return d;
	}

	async function onModeChange(human: boolean, convId: number) {
		if (human === humanMode) return;
		humanMode = human;
		if (sending) controller?.abort();
		try {
			await reload(convId);
			scrollToBottom();
		} catch {
			/* the stream keeps delivering */
		}
	}

	// One live channel per open conversation; closed when it changes or the page goes away.
	$effect(() => {
		const id = conversationId;
		if (!id || !auth.isAuthenticated) return;
		const sub = subscribeLive({
			url: chatApi.streamUrl(id),
			onMessage: appendLive,
			onModeChange: (c) => onModeChange(c.human_mode, id),
			getAfterId: () => lastLiveId,
			onResync: async () => {
				try {
					const d = await chatApi.conversation(id);
					if (conversationId === id) humanMode = adminMode(d.conversation);
				} catch {
					/* keep the view */
				}
			},
			onRateLimited: (ms, message) =>
				ui.toast('Koneksi live ditunda', 'info', `${message ?? 'Terlalu banyak koneksi live.'} Dicoba lagi dalam ${Math.ceil(ms / 1000)} detik.`),
			onUnauthorized: async () => {
				// There is no refresh token: asking for the session again is the one check, and it signs
				// out here when the server no longer knows it (e.g. signed out in another tab).
				await auth.fetchSession();
				if (auth.isAuthenticated) return true;
				resetChat();
				drawerOpen = false;
				conversations = [];
				conversationsTotal = 0;
				groups = [];
				balance = null;
				ui.toast('Sesi berakhir', 'error', 'Silakan masuk kembali.');
				return false;
			},
			onGone: () => {
				conversations = conversations.filter((c) => c.id !== id);
				if (conversationId !== id) return;
				resetChat();
				ui.toast('Percakapan sudah dihapus', 'info');
				refreshConversations();
			}
		});
		return () => sub.close();
	});

	// Countdown for the admin button.
	$effect(() => {
		if (adminCooldownUntil <= Date.now()) return;
		const t = setInterval(() => {
			now = Date.now();
			if (now >= adminCooldownUntil) clearInterval(t);
		}, 1000);
		return () => clearInterval(t);
	});

	// ---------------- Sending ----------------
	function handleError(e: unknown, retryText: string) {
		const status = errorStatus(e);
		const body = errorBody(e);
		const message = body.message || (e as Error)?.message || 'Terjadi kesalahan. Coba lagi.';
		if (status === 409) {
			// At the conversation cap: keep the question in the input for after making room.
			capReached = true;
			if (!input) {
				input = retryText;
				tick().then(autoGrow);
			}
			return;
		}
		if (status === 402 || body.code === 'insufficient_balance' || body.code === 'free_limit_reached') {
			loadBalance();
			failure = { message, retryText };
			return;
		}
		if (status === 400 && !conversationId) {
			// Category no longer valid: pick again.
			ui.toast('Kategori tidak valid', 'error', 'Silakan pilih kategori lagi.');
			category = null;
			pendingMessage = retryText;
			ensureCategories(true);
			pickerOpen = true;
			return;
		}
		if (status === 429 && body.retry_after_seconds) {
			failure = { message: `Terlalu banyak permintaan. Coba lagi dalam ${body.retry_after_seconds} detik.`, retryText };
			return;
		}
		if (status === 401) {
			failure = { message: 'Sesi berakhir. Silakan masuk kembali.', retryText };
			return;
		}
		if (status === 413) {
			failure = { message: 'Pesan terlalu panjang (maksimal 2000 karakter).', retryText };
			return;
		}
		if (status >= 502 || /rate.?limit|overload|too many|unavailable|busy/i.test(message)) {
			failure = { message: 'Layanan AI sedang ramai. Tunggu sebentar lalu coba lagi. Saldo Anda tidak terpotong.', retryText };
			return;
		}
		failure = { message, retryText };
	}

	async function ask(text: string) {
		failure = null;
		capReached = false;
		const userMsg: Msg = { key: `l${++localSeq}`, role: 'user', text, books: [], suggestions: [], adminReply: false };
		const answer: Msg = { key: `l${++localSeq}`, role: 'assistant', text: '', books: [], suggestions: [], adminReply: false, streaming: true };
		messages.push(userMsg, answer);
		// Work on the proxied copy so streamed text shows up.
		const live = messages[messages.length - 1];
		sending = true;
		controller = new AbortController();
		nearBottom = true;
		const wasNew = !conversationId;
		try {
			const res = await sendChat(
				{ message: text, ...(conversationId ? { conversation_id: conversationId } : { category_id: category?.id }) },
				{ onToken: (t) => (live.text += t), onBillingMode: (m) => (cheapMode = m === 'cheap') },
				controller.signal
			);
			if (res.kind === 'needs_category') {
				messages = messages.filter((m) => m !== live && m.key !== userMsg.key);
				categories = res.categories.length ? res.categories : categories;
				pendingMessage = text;
				pickerOpen = true;
				return;
			}
			if (res.kind === 'human_mode') {
				messages = messages.filter((m) => m !== live);
				conversationId = res.conversationId;
				await onModeChange(true, res.conversationId);
				return;
			}
			const meta = res.meta;
			live.streaming = false;
			live.id = meta.message_id;
			live.books = meta.books ?? [];
			live.suggestions = meta.suggested_categories ?? [];
			if (meta.message_id && meta.message_id > lastLiveId) lastLiveId = meta.message_id;
			if (meta.conversation_id) conversationId = meta.conversation_id;
			if (wasNew) refreshConversations();
			const b = meta.billing;
			if (b && balance) {
				cheapMode = b.mode === 'cheap';
				const free = balance.free;
				balance = {
					...balance,
					balance_mrp: b.balance_mrp,
					balance_rp: Math.floor(b.balance_mrp / 1000),
					free: b.source === 'free' ? { ...free, used: free.used + 1, remaining: Math.max(free.remaining - 1, 0) } : free
				};
			} else if (b) loadBalance();
		} catch (e) {
			live.streaming = false;
			if ((e as Error)?.name === 'AbortError') {
				// Stopped by the user: keep what arrived.
				if (!live.text) messages = messages.filter((m) => m !== live);
				// A new conversation already exists on the server, but its id only comes with `meta`:
				// pick it up so the next question continues it instead of opening another one.
				if (wasNew && !conversationId && messages.some((m) => m.key === userMsg.key)) adoptNewest(text);
				return;
			}
			// Take the question back off the screen; "Coba lagi" sends it again.
			messages = messages.filter((m) => m !== live && m.key !== userMsg.key);
			handleError(e, text);
		} finally {
			sending = false;
			controller = null;
		}
	}

	async function adoptNewest(text: string) {
		try {
			const c = (await chatApi.conversations(1, 1)).conversations?.[0];
			if (c && !conversationId && c.title && text.startsWith(c.title.replace(/…$/, '').slice(0, 30))) conversationId = c.id;
		} catch {
			/* the next question starts a new conversation */
		}
		refreshConversations();
	}

	async function sendLive(text: string) {
		const id = conversationId;
		if (!id) return;
		sending = true;
		try {
			const res = await chatApi.sendLive(id, text);
			if (res.human_mode === false) {
				// Released back to the AI meanwhile: show the fresh answer.
				humanMode = false;
				await reload(id);
			}
			// Otherwise the live channel brings the message and the admin's reply.
		} catch {
			ui.toast('Gagal mengirim pesan', 'error');
			input = text;
			tick().then(autoGrow);
		} finally {
			sending = false;
		}
	}

	function send() {
		const text = input.trim();
		if (!text || sending || !auth.isAuthenticated) return;
		input = '';
		tick().then(autoGrow);
		if (humanMode && conversationId) return void sendLive(text);
		if (outOfCredit) {
			failure = { message: 'Saldo habis dan jatah gratis hari ini sudah terpakai. Isi saldo untuk melanjutkan.', retryText: text };
			return;
		}
		if (!conversationId && !category) {
			pendingMessage = text;
			ensureCategories();
			pickerOpen = true;
			return;
		}
		ask(text);
	}

	function pickCategory(c: ChatCategory) {
		category = { id: c.id, name: c.name };
		pickerOpen = false;
		const text = pendingMessage;
		pendingMessage = '';
		if (text) ask(text);
		else tick().then(() => inputEl?.focus());
	}
	function closePicker() {
		pickerOpen = false;
		// Give the held question back to the input.
		if (pendingMessage && !input) {
			input = pendingMessage;
			tick().then(autoGrow);
		}
		pendingMessage = '';
	}

	function retry() {
		const text = failure?.retryText;
		failure = null;
		if (text) ask(text);
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
			e.preventDefault();
			send();
		}
	}

	// ---------------- Admin ----------------
	async function requestAdmin() {
		if (!auth.isAuthenticated || requestingHuman || humanMode || adminWait) return;
		requestingHuman = true;
		capReached = false;
		try {
			const res = await chatApi.requestHuman(conversationId);
			conversationId = res.conversation_id;
			await onModeChange(true, res.conversation_id);
			refreshConversations();
		} catch (e) {
			const status = errorStatus(e);
			const body = errorBody(e);
			if (status === 429) {
				// No automatic retry: the button waits out the server's window.
				const wait = body.retry_after_seconds && body.retry_after_seconds > 0 ? body.retry_after_seconds : 60;
				adminCooldownUntil = Date.now() + wait * 1000;
				now = Date.now();
				ui.toast('Terlalu sering meminta admin', 'error', `${body.message ?? 'Coba lagi nanti.'} Bisa dicoba lagi dalam ${formatWait(wait)}.`);
			} else if (status === 409) {
				capReached = true;
			} else {
				ui.toast('Gagal menghubungi admin', 'error', body.message);
			}
		} finally {
			requestingHuman = false;
		}
	}

	function askSuggested(c: SuggestedCategory) {
		resetChat();
		category = { id: c.id, name: c.name };
		tick().then(() => inputEl?.focus());
	}

	// ---------------- History ----------------
	function resetChat() {
		controller?.abort();
		humanMode = false;
		lastLiveId = 0;
		messages = [];
		conversationId = undefined;
		category = null;
		pendingMessage = '';
		pickerOpen = false;
		failure = null;
		capReached = false;
	}
	function newChat() {
		resetChat();
		drawerOpen = false;
	}
	function openDrawer() {
		drawerOpen = true;
		renamingId = null;
		refreshConversations();
		refreshGroups();
	}
	async function openConversation(id: number) {
		controller?.abort();
		drawerOpen = false;
		try {
			const d = await chatApi.conversation(id);
			failure = null;
			capReached = false;
			messages = d.messages.map(fromRecord);
			category = d.conversation.category;
			humanMode = adminMode(d.conversation);
			lastLiveId = maxId(d.messages);
			conversationId = id;
			scrollToBottom();
		} catch {
			ui.toast('Gagal memuat percakapan', 'error');
		}
	}
	async function removeConversation(c: ConversationListItem) {
		if (sending) return;
		if (!confirm(`Hapus percakapan "${c.title || 'Tanpa judul'}"?`)) return;
		try {
			await chatApi.deleteConversation(c.id);
			conversations = conversations.filter((x) => x.id !== c.id);
			conversationsTotal = Math.max(conversationsTotal - 1, conversations.length);
			capReached = false;
			if (conversationId === c.id) resetChat();
			refreshGroups();
		} catch (e) {
			// 409 request_in_progress: an answer is still being written (also after "Hentikan"). Not deleted.
			const body = errorBody(e);
			ui.toast('Gagal menghapus percakapan', 'error', body.code === 'request_in_progress' ? body.message : undefined);
		}
	}
	function startRename(c: ConversationListItem) {
		renamingId = c.id;
		renameDraft = c.title || '';
	}
	async function saveRename(id: number) {
		const title = renameDraft.trim();
		if (!title || savingTitle) return;
		savingTitle = true;
		try {
			const d = await chatApi.renameConversation(id, title);
			conversations = conversations.map((c) => (c.id === id ? { ...c, title: d.title, updated_at: d.updated_at } : c));
			renamingId = null;
		} catch (e) {
			ui.toast('Gagal mengubah judul', 'error', errorBody(e).message);
		} finally {
			savingTitle = false;
		}
	}
	async function moveTo(groupId: number | null) {
		const c = moving;
		if (!c || movingBusy) return;
		movingBusy = true;
		try {
			const d = await chatApi.moveConversation(c.id, groupId);
			conversations = conversations.map((x) => (x.id === c.id ? { ...x, group: d.group } : x));
			refreshGroups();
			moving = null;
		} catch (e) {
			ui.toast('Gagal memindahkan percakapan', 'error', errorBody(e).message);
		} finally {
			movingBusy = false;
		}
	}
	async function addGroup() {
		const name = newGroupName.trim();
		if (!name || creatingGroup) return;
		creatingGroup = true;
		try {
			groups = [...groups, await chatApi.createGroup(name)];
			newGroupName = '';
		} catch (e) {
			if (errorStatus(e) === 409) ui.toast('Batas grup tercapai', 'error', 'Hapus salah satu grup sebelum membuat yang baru.');
			else ui.toast('Gagal membuat grup', 'error', errorBody(e).message);
		} finally {
			creatingGroup = false;
		}
	}
	async function saveGroupName() {
		const id = editingGroupId;
		const name = editingGroupName.trim();
		if (id == null || !name) return;
		try {
			await chatApi.renameGroup(id, name);
			groups = groups.map((g) => (g.id === id ? { ...g, name } : g));
			conversations = conversations.map((c) => (c.group?.id === id ? { ...c, group: { id, name } } : c));
			editingGroupId = null;
		} catch (e) {
			ui.toast('Gagal mengubah nama grup', 'error', errorBody(e).message);
		}
	}
	async function removeGroup(g: ConversationGroup) {
		if (!confirm(`Hapus grup "${g.name}"? Percakapan di dalamnya tidak akan terhapus.`)) return;
		try {
			await chatApi.deleteGroup(g.id);
			groups = groups.filter((x) => x.id !== g.id);
			conversations = conversations.map((c) => (c.group?.id === g.id ? { ...c, group: null } : c));
		} catch {
			ui.toast('Gagal menghapus grup', 'error');
		}
	}

	async function copy(m: Msg) {
		try {
			await navigator.clipboard.writeText(m.role === 'assistant' ? toWhatsAppText(m.text) : m.text);
		} catch {
			ui.toast('Gagal menyalin pesan', 'error');
			return;
		}
		copiedKey = m.key;
		setTimeout(() => copiedKey === m.key && (copiedKey = null), 1500);
	}

	onMount(() => {
		if (!auth.isAuthenticated) return;
		refreshConversations();
		ensureCategories();
		loadBalance();
		return () => controller?.abort();
	});

	const iconBtn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700';
	const rowBtn = 'flex h-11 w-10 shrink-0 items-center justify-center rounded-full text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-600';
	const adminBtn =
		'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-green-700 px-4 py-2 text-base font-medium text-white hover:bg-green-800 disabled:opacity-60';
	const chip = 'inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-sm font-medium text-gold-ink dark:bg-yellow-500/15 dark:text-yellow-400';
</script>

<Seo title="Chatbot" path="/chatbot" noindex />

<div class="relative flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
	<header class="flex shrink-0 items-center gap-2 border-b border-gray-100 bg-white px-2 py-2 dark:border-gray-700 dark:bg-gray-800">
		<button aria-label="Kembali" onclick={() => goBack('/')} class={iconBtn}><IconBack class="h-6 w-6" /></button>
		<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary dark:bg-yellow-500"><IconRobot class="h-5 w-5 text-black" /></div>
		<div class="min-w-0 flex-1">
			<h1 class="truncate text-lg font-semibold text-black dark:text-white">MasterLu AI</h1>
			{#if category}<span class="{chip} mt-0.5 max-w-full truncate"><IconTag class="h-3.5 w-3.5 shrink-0" />{category.name}</span>{/if}
		</div>
		{#if messages.length}
			<button aria-label="Obrolan baru" onclick={newChat} class={iconBtn}><IconNew class="h-6 w-6" /></button>
		{/if}
		{#if auth.isAuthenticated}
			<button aria-label="Riwayat percakapan" onclick={openDrawer} class={iconBtn}><IconHistory class="h-6 w-6" /></button>
		{/if}
	</header>

	{#if humanMode}
		<div class="flex shrink-0 items-center gap-1.5 border-b border-green-100 bg-green-50 px-3 py-2 text-base dark:border-green-900/40 dark:bg-green-900/20">
			<IconAdmin class="h-5 w-5 shrink-0 text-green-800 dark:text-green-400" />
			<span class="text-green-900 dark:text-green-300">Terhubung dengan admin, menunggu balasan.</span>
		</div>
	{:else if balance && freeTier}
		<div class="flex shrink-0 items-center gap-1.5 border-b border-green-100 bg-green-50 px-3 py-2 text-base dark:border-green-900/40 dark:bg-green-900/20">
			<IconGift class="h-5 w-5 shrink-0 text-green-800 dark:text-green-400" />
			<span class="text-green-900 dark:text-green-300">Semua pertanyaan sedang gratis, tanya sepuasnya.</span>
		</div>
	{:else if balance}
		<a href="/saldo" class="flex min-h-11 shrink-0 items-center gap-1.5 border-b border-gray-100 bg-white px-3 text-base text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
			<IconWallet class="h-5 w-5 shrink-0" />
			<span class={balance.low_balance ? 'font-medium text-red-600 dark:text-red-400' : ''}>{formatRp(balance.balance_rp)}</span>
			{#if freeLeft > 0}<span aria-hidden="true">·</span><span>{freeLeft} pertanyaan gratis</span>{/if}
			<IconChevronRight class="ml-auto h-5 w-5 shrink-0" />
		</a>
	{/if}

	{#if auth.isAuthenticated && cheapMode && !outOfCredit && !freeTier && !humanMode}
		<p class="shrink-0 border-b border-yellow-100 bg-yellow-50 px-3 py-2 text-base text-yellow-900 dark:border-yellow-900/40 dark:bg-yellow-900/20 dark:text-yellow-300">
			Saldo menipis: jawaban sementara tanpa ringkasan bab. Isi saldo untuk jawaban lengkap.
		</p>
	{/if}
	{#if auth.isAuthenticated && outOfCredit && !humanMode}
		<div class="flex shrink-0 items-center gap-2 border-b border-yellow-100 bg-yellow-50 px-3 py-2 dark:border-yellow-900/40 dark:bg-yellow-900/20">
			<p class="flex-1 text-base text-yellow-900 dark:text-yellow-300">Saldo habis dan jatah gratis hari ini sudah terpakai.</p>
			<a href="/saldo" class="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-green-700 px-3 text-base font-medium text-white"><IconWalletPlus class="h-5 w-5" />Isi Saldo</a>
		</div>
	{/if}
	{#if capReached}
		<div class="shrink-0 border-b border-yellow-100 bg-yellow-50 px-3 py-2 dark:border-yellow-900/40 dark:bg-yellow-900/20" role="alert">
			<p class="text-base text-yellow-900 dark:text-yellow-300">
				Batas percakapan tercapai. Hapus salah satu percakapan lama untuk memulai yang baru, atau lanjutkan percakapan lama.
			</p>
			<div class="mt-1.5 flex gap-2">
				<button onclick={openDrawer} class="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-4 text-base font-medium text-black"><IconHistory class="h-5 w-5" />Buka Riwayat</button>
				<button onclick={() => (capReached = false)} class="min-h-11 rounded-full px-3 text-base text-gray-700 dark:text-gray-300">Tutup</button>
			</div>
		</div>
	{/if}

	<!-- Messages -->
	<div bind:this={scrollEl} onscroll={updateScroll} class="scrollbar-hide min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4" style="font-size: {fontSize}px">
		{#if !messages.length}
			<div class="flex min-h-full flex-col items-center px-2 py-2 text-center">
				{#if !auth.isAuthenticated}
					<p class="mt-8 mb-4 max-w-xs text-lg text-gray-700 dark:text-gray-300">Silakan masuk terlebih dahulu untuk menggunakan chatbot.</p>
					<a href="/lainnya" class="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-base font-medium text-black">Masuk di menu Lainnya</a>
				{:else}
					<p class="mb-4 max-w-xs text-lg leading-relaxed text-gray-700 dark:text-gray-300">
						{category ? `Kategori "${category.name}" dipilih. Ketik pertanyaan Anda di bawah.` : 'Pilih kategori untuk memulai percakapan.'}
					</p>
					{#if !humanMode}
						<button onclick={requestAdmin} disabled={requestingHuman || adminWait > 0} class="{adminBtn} mb-4 w-full max-w-xs">
							<IconHeadset class="h-5 w-5 shrink-0" />
							{adminWait ? `Coba lagi dalam ${formatWait(adminWait)}` : 'Chat dengan Admin'}
						</button>
					{/if}
					<div class="w-full text-left">
						<CategoryTree {categories} selectedId={category?.id ?? null} loading={loadingCategories} onselect={pickCategory} />
					</div>
				{/if}
			</div>
		{/if}

		{#each messages as m (m.key)}
			{#if m.role === 'user'}
				<div class="flex flex-col items-end">
					<div class="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 leading-relaxed break-words whitespace-pre-wrap text-black dark:bg-yellow-500">{m.text}</div>
					<button onclick={() => copy(m)} class="mt-0.5 flex min-h-9 items-center gap-1 px-1 text-sm text-gray-600 dark:text-gray-400" aria-label="Salin pesan">
						{#if copiedKey === m.key}<IconCheck class="h-4 w-4" />Disalin{:else}<IconCopy class="h-4 w-4" />Salin{/if}
					</button>
				</div>
			{:else}
				<div class="flex gap-2">
					<div class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary dark:bg-yellow-500"><IconRobot class="h-4 w-4 text-black" /></div>
					<div class="min-w-0 max-w-[88%] space-y-1.5">
						{#if m.adminReply}<span class={chip}><IconAdminCheck class="h-3.5 w-3.5 shrink-0" />Dijawab Admin</span>{/if}
						<div class="rounded-2xl rounded-bl-md border border-gray-200 bg-white px-4 py-2.5 leading-relaxed break-words text-black dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
							{#if m.text}
								<div class="chat-md">{@html renderChatMarkdown(m.text)}</div>
							{:else if m.streaming}
								<span class="inline-flex gap-1.5 py-1" aria-label="Sedang mengetik">
									{#each [0, 200, 400] as d (d)}<span class="typing-dot h-2 w-2 rounded-full bg-gray-400" style="animation-delay: {d}ms"></span>{/each}
								</span>
							{:else}
								<span class="text-gray-600 italic dark:text-gray-400">Maaf, tidak ada jawaban. Silakan coba lagi.</span>
							{/if}
						</div>
						{#if m.text && !m.streaming}
							<button onclick={() => copy(m)} class="flex min-h-9 items-center gap-1 px-1 text-sm text-gray-600 dark:text-gray-400" aria-label="Salin pesan">
								{#if copiedKey === m.key}<IconCheck class="h-4 w-4" />Disalin{:else}<IconCopy class="h-4 w-4" />Salin{/if}
							</button>
						{/if}
						{#if m.books.length}
							<div class="space-y-1.5">
								<p class="px-1 text-sm font-semibold tracking-wide text-gray-600 uppercase dark:text-gray-400">Artikel Terkait</p>
								{#each m.books as s, i (`${s.content_type}-${s.content_id}-${s.segment_id ?? i}`)}
									{@const href = linkFor(s)}
									{@const Icon = iconFor[s.content_type] ?? IconBook}
									<svelte:element
										this={href ? 'a' : 'div'}
										{href}
										class="block rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-700 dark:bg-gray-800 {href ? 'hover:border-primary dark:hover:border-yellow-500' : ''}"
									>
										<div class="flex items-start gap-2">
											<Icon class="mt-1 h-4 w-4 shrink-0 text-gold-ink dark:text-yellow-400" />
											<div class="min-w-0 text-base">
												<p class="truncate font-medium text-black dark:text-white">{s.title || s.category_title || 'Sumber'}</p>
												<div class="mt-0.5 flex items-center gap-1.5">
													{#if s.chapter_title || s.category_title}<p class="truncate text-sm text-gray-600 dark:text-gray-400">{s.chapter_title || s.category_title}</p>{/if}
													{#if s.timestamp_formatted}<span class="{chip} shrink-0 text-xs"><IconClock class="h-3 w-3" />{s.timestamp_formatted}</span>{/if}
												</div>
												{#if s.snippet}<p class="mt-0.5 line-clamp-2 text-sm text-gray-700 dark:text-gray-400">{s.snippet}</p>{/if}
											</div>
										</div>
									</svelte:element>
								{/each}
							</div>
						{/if}
						{#if m.suggestions.length}
							<div class="space-y-1.5">
								<p class="px-1 text-sm font-semibold tracking-wide text-gray-600 uppercase dark:text-gray-400">Coba kategori lain</p>
								<div class="flex flex-wrap gap-1.5">
									{#each m.suggestions as c (c.id)}
										<button
											onclick={() => askSuggested(c)}
											disabled={sending}
											class="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-3 text-base font-medium text-gold-ink hover:bg-primary/20 disabled:opacity-50 dark:border-yellow-500/40 dark:bg-yellow-500/10 dark:text-yellow-400"
										>
											<IconTagOutline class="h-4 w-4 shrink-0" />{c.name}
										</button>
									{/each}
								</div>
							</div>
						{/if}
					</div>
				</div>
			{/if}
		{/each}

		{#if showAdminCta}
			<div class="flex justify-center pt-1">
				<button onclick={requestAdmin} disabled={requestingHuman || adminWait > 0} class={adminBtn}>
					<IconHeadset class="h-5 w-5 shrink-0" />
					{adminWait ? `Coba lagi dalam ${formatWait(adminWait)}` : 'Chat dengan Admin'}
				</button>
			</div>
		{/if}

		{#if failure}
			<div class="flex gap-2" role="alert">
				<div class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40"><IconAlert class="h-4 w-4 text-red-600" /></div>
				<div class="max-w-[85%]">
					<div class="rounded-2xl rounded-bl-md border border-red-100 bg-red-50 px-4 py-2.5 text-base text-red-800 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300">{failure.message}</div>
					<div class="flex gap-1">
						<button onclick={retry} class="min-h-11 px-2 text-base font-medium text-gold-ink dark:text-yellow-400">Coba lagi</button>
						{#if outOfCredit}<a href="/saldo" class="inline-flex min-h-11 items-center px-2 text-base font-medium text-gold-ink dark:text-yellow-400">Isi Saldo</a>{/if}
					</div>
				</div>
			</div>
		{/if}

		{#if showScrollBtn}
			<div class="pointer-events-none sticky bottom-2 z-10 flex">
				<button transition:fade={{ duration: 150 }} aria-label="Gulir ke bawah" onclick={() => scrollToBottom('smooth')} class="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
					<IconChevronDown class="h-6 w-6" />
				</button>
			</div>
		{/if}
	</div>

	<!-- Input -->
	<div class="relative shrink-0 border-t border-gray-100 bg-white px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-gray-700 dark:bg-gray-800">
		<FabZoom bind:isOpen={toolsOpen} class="absolute right-0 bottom-full z-20" onzoomin={() => (fontSize = Math.min(fontSize + 2, 28))} onzoomout={() => (fontSize = Math.max(fontSize - 2, 14))} onscrolltop={() => scrollEl?.scrollTo({ top: 0, behavior: 'smooth' })} />
		<div class="flex items-end gap-2">
			<textarea
				bind:this={inputEl}
				bind:value={input}
				rows="1"
				maxlength="2000"
				aria-label="Pesan"
				disabled={!auth.isAuthenticated || (outOfCredit && !humanMode)}
				placeholder={humanMode ? 'Tulis pesan ke admin...' : outOfCredit ? 'Saldo habis' : 'Tulis pertanyaan...'}
				oninput={autoGrow}
				{onkeydown}
				class="max-h-32 min-h-11 flex-1 resize-none rounded-2xl bg-gray-100 px-4 py-2.5 text-lg text-black placeholder:text-gray-500 focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-60 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400"
			></textarea>
			{#if sending && !humanMode}
				<button aria-label="Hentikan" onclick={() => controller?.abort()} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-100"><IconStop class="h-5 w-5" /></button>
			{:else}
				<button aria-label="Kirim" onclick={send} disabled={!canSend} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-black disabled:opacity-40 dark:bg-yellow-500"><IconSend class="h-5 w-5" /></button>
			{/if}
		</div>
	</div>

	<!-- History drawer -->
	{#if drawerOpen}
		<button class="absolute inset-0 z-30 bg-black/40" aria-label="Tutup riwayat" onclick={() => (drawerOpen = false)} transition:fade={{ duration: 150 }}></button>
		<aside class="absolute inset-y-0 left-0 z-40 flex w-[92%] max-w-sm flex-col bg-white shadow-xl dark:bg-gray-800" transition:fly={{ x: -320, duration: 200 }} aria-label="Riwayat percakapan">
			<div class="flex shrink-0 items-center justify-between border-b border-gray-100 py-2 pr-1 pl-4 dark:border-gray-700">
				<h2 class="text-xl font-semibold text-black dark:text-white">Riwayat</h2>
				<div class="flex">
					<button aria-label="Kelola grup" onclick={() => ((groupManagerOpen = true), (editingGroupId = null), refreshGroups())} class={iconBtn}><IconFolderCog class="h-6 w-6" /></button>
					<button aria-label="Tutup" onclick={() => (drawerOpen = false)} class={iconBtn}><IconClose class="h-6 w-6" /></button>
				</div>
			</div>
			<div class="shrink-0 px-3 py-3">
				<button onclick={newChat} class="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-base font-medium text-black dark:bg-yellow-500"><IconPlus class="h-5 w-5" />Obrolan Baru</button>
				{#if conversationsTotal}<p class="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">{conversationsTotal} percakapan</p>{/if}
			</div>
			<div
				class="scrollbar-hide min-h-0 flex-1 overflow-y-auto px-3 pb-4"
				onscroll={(e) => {
					const el = e.currentTarget;
					if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) loadMoreConversations();
				}}
			>
				{#if loadingList && !conversations.length}
					<div class="flex justify-center py-8"><IconLoading class="h-6 w-6 animate-spin text-gray-500" /></div>
				{:else if !conversations.length}
					<p class="py-8 text-center text-base text-gray-600 dark:text-gray-400">Belum ada percakapan.</p>
				{:else}
					{#each sections.list as s (s.group.id)}
						<div class="mb-1">
							<button onclick={() => (collapsed.has(s.group.id) ? collapsed.delete(s.group.id) : collapsed.add(s.group.id))} aria-expanded={!collapsed.has(s.group.id)} class="flex min-h-11 w-full items-center gap-1.5 rounded-lg px-2 text-left text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700">
								<IconChevronDown class="h-4 w-4 shrink-0 transition-transform {collapsed.has(s.group.id) ? '-rotate-90' : ''}" />
								<IconFolder class="h-4 w-4 shrink-0 text-gold-ink dark:text-yellow-400" />
								<span class="truncate text-sm font-semibold tracking-wide uppercase">{s.group.name}</span>
								<span class="ml-auto shrink-0 text-sm">{s.group.conversation_count}</span>
							</button>
							{#if !collapsed.has(s.group.id)}
								<ul class="space-y-1 pl-2">
									{#each s.items as c (c.id)}{@render row(c)}{/each}
									{#if !s.items.length}
										<li class="px-3 py-2 text-sm text-gray-600 dark:text-gray-400">{s.group.conversation_count ? 'Belum termuat, gulir untuk memuat lebih banyak.' : 'Grup masih kosong.'}</li>
									{/if}
								</ul>
							{/if}
						</div>
					{/each}
					{#if sections.ungrouped.length}
						{#if sections.list.length}<p class="px-2 py-1.5 text-sm font-semibold tracking-wide text-gray-600 uppercase dark:text-gray-400">Tanpa grup</p>{/if}
						<ul class="space-y-1">{#each sections.ungrouped as c (c.id)}{@render row(c)}{/each}</ul>
					{/if}
				{/if}
				{#if conversations.length < conversationsTotal}
					<div class="py-4 text-center">
						{#if loadingMore}<IconLoading class="mx-auto h-5 w-5 animate-spin text-gray-500" />{:else}<button onclick={loadMoreConversations} class="min-h-11 px-3 text-base font-medium text-gold-ink dark:text-yellow-400">Muat lebih banyak</button>{/if}
					</div>
				{/if}
			</div>
		</aside>
	{/if}

	{#if groupManagerOpen}
		<Sheet title="Kelola grup" onclose={() => (groupManagerOpen = false)}>
			<p class="mb-3 text-base text-gray-600 dark:text-gray-400">Grup hanya untuk merapikan riwayat Anda. Menghapus grup tidak menghapus percakapan.</p>
			<div class="mb-3 flex gap-2">
				<input bind:value={newGroupName} maxlength="100" placeholder="Nama grup baru" aria-label="Nama grup baru" onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), addGroup())} class="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 text-base text-black focus:border-primary focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
				<button onclick={addGroup} disabled={!newGroupName.trim() || creatingGroup} class="min-h-11 shrink-0 rounded-xl bg-primary px-4 text-base font-medium text-black disabled:opacity-40 dark:bg-yellow-500">Tambah</button>
			</div>
			{#if !groups.length}
				<p class="py-6 text-center text-base text-gray-600 dark:text-gray-400">Belum ada grup.</p>
			{:else}
				<ul class="space-y-1 pb-2">
					{#each groups as g (g.id)}
						<li class="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-1.5 dark:border-gray-700">
							{#if editingGroupId === g.id}
								<input bind:value={editingGroupName} maxlength="100" aria-label="Nama grup" onkeydown={(e) => (e.key === 'Enter' ? (e.preventDefault(), saveGroupName()) : e.key === 'Escape' && (e.stopPropagation(), (editingGroupId = null)))} class="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-base text-black focus:border-primary focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
								<button aria-label="Simpan" onclick={saveGroupName} disabled={!editingGroupName.trim()} class="{iconBtn} text-green-700 dark:text-green-400"><IconCheck class="h-5 w-5" /></button>
								<button aria-label="Batal" onclick={() => (editingGroupId = null)} class={iconBtn}><IconClose class="h-5 w-5" /></button>
							{:else}
								<IconFolder class="h-5 w-5 shrink-0 text-gold-ink dark:text-yellow-400" />
								<div class="min-w-0 flex-1">
									<p class="truncate text-base text-black dark:text-white">{g.name}</p>
									<p class="text-sm text-gray-600 dark:text-gray-400">{g.conversation_count} percakapan</p>
								</div>
								<button aria-label="Ubah nama {g.name}" onclick={() => ((editingGroupId = g.id), (editingGroupName = g.name))} class={iconBtn}><IconPencil class="h-5 w-5" /></button>
								<button aria-label="Hapus grup {g.name}" onclick={() => removeGroup(g)} class="{iconBtn} hover:text-red-600"><IconTrash class="h-5 w-5" /></button>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</Sheet>
	{/if}

	{#if moving}
		{@const cur = moving}
		<Sheet title="Pindahkan ke grup" onclose={() => (moving = null)}>
			<p class="mb-3 truncate text-base text-gray-600 dark:text-gray-400">"{cur.title || 'Tanpa judul'}"</p>
			<div class="space-y-1 pb-2">
				{#each [...groups.map((g) => ({ id: g.id as number | null, name: g.name })), { id: null, name: 'Tanpa grup' }] as opt (opt.id ?? 'none')}
					{@const on = (cur.group?.id ?? null) === opt.id}
					<button onclick={() => moveTo(opt.id)} disabled={movingBusy} aria-pressed={on} class="flex min-h-12 w-full items-center gap-2 rounded-xl border px-3 text-left disabled:opacity-50 {on ? 'border-primary bg-primary/10 dark:border-yellow-500 dark:bg-yellow-500/10' : 'border-gray-200 dark:border-gray-700'}">
						{#if opt.id === null}<IconFolderOff class="h-5 w-5 shrink-0 text-gray-500" />{:else}<IconFolder class="h-5 w-5 shrink-0 text-gold-ink dark:text-yellow-400" />{/if}
						<span class="truncate text-base text-black dark:text-white">{opt.name}</span>
						{#if on}<IconCheck class="ml-auto h-5 w-5 shrink-0 text-gold-ink dark:text-yellow-400" />{/if}
					</button>
				{/each}
				{#if !groups.length}<p class="py-3 text-center text-base text-gray-600 dark:text-gray-400">Belum ada grup. Buat dulu lewat ikon folder di Riwayat.</p>{/if}
			</div>
		</Sheet>
	{/if}

	{#if pickerOpen}
		<Sheet title="Pilih kategori pertanyaan" onclose={closePicker}>
			<p class="mb-3 text-base text-gray-600 dark:text-gray-400">Kategori menentukan sumber jawaban dan tidak bisa diubah setelah percakapan dimulai.</p>
			{#if pendingMessage}<p class="mb-3 line-clamp-2 rounded-xl bg-gray-100 px-3 py-2 text-base text-gray-800 dark:bg-gray-700/60 dark:text-gray-200">"{pendingMessage}"</p>{/if}
			<div class="pb-2"><CategoryTree {categories} loading={loadingCategories} onselect={pickCategory} /></div>
		</Sheet>
	{/if}
</div>

{#snippet row(c: ConversationListItem)}
	{#if renamingId === c.id}
		<li class="flex items-center gap-1 rounded-xl bg-gray-100 px-2 py-1.5 dark:bg-gray-700">
			<input bind:value={renameDraft} maxlength="255" aria-label="Judul percakapan" {@attach (el) => el.focus()} onkeydown={(e) => (e.key === 'Enter' ? (e.preventDefault(), saveRename(c.id)) : e.key === 'Escape' && (renamingId = null))} class="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-base text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
			<button aria-label="Simpan judul" onclick={() => saveRename(c.id)} disabled={!renameDraft.trim() || savingTitle} class="{iconBtn} text-green-700 dark:text-green-400"><IconCheck class="h-5 w-5" /></button>
			<button aria-label="Batal" onclick={() => (renamingId = null)} class={iconBtn}><IconClose class="h-5 w-5" /></button>
		</li>
	{:else}
		<li class="flex items-center rounded-xl {c.id === conversationId ? 'bg-primary/10 dark:bg-yellow-500/10' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}">
			<button onclick={() => openConversation(c.id)} class="flex min-h-12 min-w-0 flex-1 items-center gap-2 py-2 pl-3 text-left">
				<IconMessage class="h-4 w-4 shrink-0 text-gray-500" />
				<span class="min-w-0 flex-1">
					<span class="block truncate text-base text-black dark:text-white">{c.title || 'Tanpa judul'}</span>
					<span class="flex items-center gap-1.5">
						{#if c.category}<span class="min-w-0 max-w-28 truncate rounded-full bg-primary/15 px-1.5 py-0.5 text-xs font-medium text-gold-ink dark:bg-yellow-500/15 dark:text-yellow-400">{c.category.name}</span>{/if}
						<span class="text-sm whitespace-nowrap text-gray-600 dark:text-gray-400">{formatDate(c.updated_at)}</span>
					</span>
				</span>
			</button>
			<button aria-label="Ubah judul" onclick={() => startRename(c)} class="{rowBtn}"><IconPencil class="h-5 w-5" /></button>
			<button aria-label="Pindahkan ke grup" onclick={() => ((moving = c), refreshGroups())} class="{rowBtn}"><IconFolderMove class="h-5 w-5" /></button>
			<button aria-label="Hapus percakapan" onclick={() => removeConversation(c)} disabled={sending} class="{rowBtn} hover:text-red-600 disabled:opacity-40"><IconTrash class="h-5 w-5" /></button>
		</li>
	{/if}
{/snippet}

<style>
	.typing-dot {
		animation: typing 1.2s infinite ease-in-out;
	}
	@keyframes typing {
		0%,
		60%,
		100% {
			transform: translateY(0);
			opacity: 0.4;
		}
		30% {
			transform: translateY(-4px);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.typing-dot {
			animation: none;
		}
	}
	.chat-md :global(p) {
		margin: 0 0 0.5rem;
	}
	.chat-md :global(p:last-child) {
		margin-bottom: 0;
	}
	.chat-md :global(:is(h3, h4, h5, h6)) {
		font-weight: 600;
		margin: 0.75rem 0 0.35rem;
		line-height: 1.3;
	}
	.chat-md :global(h3) {
		font-size: 1.15em;
	}
	.chat-md :global(:is(h4, h5, h6)) {
		font-size: 1.05em;
	}
	.chat-md :global(:is(ul, ol)) {
		margin: 0.25rem 0 0.5rem;
		padding-left: 1.25rem;
	}
	.chat-md :global(ul) {
		list-style: disc;
	}
	.chat-md :global(ol) {
		list-style: decimal;
	}
	.chat-md :global(li) {
		margin: 0.15rem 0;
	}
	.chat-md :global(li::marker) {
		color: var(--color-gold-ink);
	}
	.chat-md :global(a) {
		color: var(--color-gold-ink);
		text-decoration: underline;
		word-break: break-word;
	}
	.chat-md :global(strong) {
		font-weight: 600;
	}
	.chat-md :global(blockquote) {
		border-left: 3px solid #c09637;
		padding: 0.25rem 0.75rem;
		margin: 0.5rem 0;
		background: rgba(192, 150, 55, 0.08);
		border-radius: 0.375rem;
	}
	.chat-md :global(code) {
		background: rgba(0, 0, 0, 0.06);
		padding: 0.1rem 0.3rem;
		border-radius: 0.25rem;
		font-size: 0.85em;
	}
	.chat-md :global(pre) {
		background: rgba(0, 0, 0, 0.06);
		padding: 0.6rem 0.75rem;
		border-radius: 0.5rem;
		overflow-x: auto;
		margin: 0.5rem 0;
	}
	.chat-md :global(pre code) {
		background: transparent;
		padding: 0;
	}
	.chat-md :global(hr) {
		margin: 0.75rem 0;
		border-color: rgba(0, 0, 0, 0.1);
	}
	:global(.dark) .chat-md :global(:is(code, pre)) {
		background: rgba(255, 255, 255, 0.08);
	}
	:global(.dark) .chat-md :global(:is(a, li::marker)) {
		color: #facc15;
	}
</style>
