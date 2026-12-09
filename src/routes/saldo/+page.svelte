<script lang="ts">
	// Port of the Nuxt /saldo page: deposit balance, topup requests over WhatsApp, and the three
	// histories (topups, balance movements, per-question usage).
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { ApiError } from '#lib/api/client.js';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { btn } from '#lib/bookmarks.js';
	import {
		deposit,
		formatDeltaRp,
		formatRp,
		type DepositBalance,
		type LedgerEntry,
		type LedgerType,
		type TopupCreated,
		type TopupInfo,
		type TopupRequest,
		type TopupStatus,
		type UsageItem,
		type UsageSummary
	} from '#lib/deposit.js';
	import Seo from '#lib/components/Seo.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import RichText from '#lib/components/RichText.svelte';
	import IconBack from '~icons/mdi/arrow-left';
	import IconLoading from '~icons/mdi/loading';
	import IconGift from '~icons/mdi/gift-outline';
	import IconAlert from '~icons/mdi/alert-outline';
	import IconPlus from '~icons/mdi/plus';
	import IconWhatsapp from '~icons/mdi/whatsapp';
	import IconChevron from '~icons/mdi/chevron-down';
	import IconTopup from '~icons/mdi/plus-circle-outline';
	import IconSpend from '~icons/mdi/chat-question-outline';
	import IconAdjust from '~icons/mdi/tune';

	type Tab = 'topups' | 'ledger' | 'usage';
	const TABS: { key: Tab; label: string }[] = [
		{ key: 'topups', label: 'Topup' },
		{ key: 'ledger', label: 'Mutasi' },
		{ key: 'usage', label: 'Pemakaian' }
	];

	let balance = $state<DepositBalance | null>(null);
	let loadingBalance = $state(true);
	let balanceFailed = $state(false);

	let tab = $state<Tab>('topups');
	let topups = $state<TopupRequest[]>([]);
	let ledger = $state<LedgerEntry[]>([]);
	let usage = $state<UsageItem[]>([]);
	let usageSummary = $state<UsageSummary | null>(null);
	// Each tab is fetched lazily, once; loading/failed are per tab so switching mid-request is safe.
	const loadedTabs = new SvelteSet<Tab>();
	const loadingTabs = new SvelteSet<Tab>();
	const failedTabs = new SvelteSet<Tab>();
	const seq: Record<Tab, number> = { topups: 0, ledger: 0, usage: 0 };

	// Topup sheet: amount form, then a confirmation step with the request number.
	let showTopup = $state(false);
	let amountRp = $state<number | null>(null);
	let creatingTopup = $state(false);
	let topupInfo = $state<TopupInfo | null>(null);
	let loadingTopupInfo = $state(false);
	let createdTopup = $state<TopupCreated | null>(null);
	const QUICK_AMOUNTS = [10000, 25000, 50000, 100000];

	const openDetails = new SvelteSet<number>();

	onMount(() => {
		if (!auth.isAuthenticated) {
			ui.toast('Anda harus login untuk mengakses halaman ini', 'error');
			goto('/lainnya', { replaceState: true });
			return;
		}
		fetchBalance();
		loadTab('topups');
	});

	async function fetchBalance() {
		loadingBalance = true;
		balanceFailed = false;
		try {
			balance = await deposit.balance();
		} catch (e) {
			console.error('Failed to load deposit balance', e);
			balanceFailed = true;
			ui.toast('Gagal memuat saldo', 'error');
		} finally {
			loadingBalance = false;
		}
	}

	async function loadTab(next: Tab, force = false) {
		tab = next;
		if (!force && (loadedTabs.has(next) || loadingTabs.has(next))) return;
		const mine = ++seq[next];
		loadingTabs.add(next);
		failedTabs.delete(next);
		try {
			if (next === 'topups') {
				const items = (await deposit.topups(1, 50)).items;
				if (mine === seq[next]) topups = items;
			} else if (next === 'ledger') {
				const items = (await deposit.ledger(1, 50)).items;
				if (mine === seq[next]) ledger = items;
			} else {
				const data = await deposit.usage(1, 50);
				if (mine === seq[next]) {
					usage = data.items;
					usageSummary = data.summary;
				}
			}
			if (mine === seq[next]) loadedTabs.add(next);
		} catch (e) {
			console.error('Failed to load deposit history', e);
			if (mine === seq[next]) {
				failedTabs.add(next);
				ui.toast('Gagal memuat riwayat', 'error');
			}
		} finally {
			if (mine === seq[next]) loadingTabs.delete(next);
		}
	}

	async function openTopup() {
		amountRp = null;
		createdTopup = null;
		showTopup = true;

		if (topupInfo || loadingTopupInfo) return;
		loadingTopupInfo = true;
		try {
			topupInfo = await deposit.topupInfo();
		} catch {
			// non-fatal: fall back to the bounds from /balance, no payment details
		} finally {
			loadingTopupInfo = false;
		}
	}

	// Bounds come from /topup-info when available, otherwise from /balance.
	const minRp = $derived(topupInfo?.min_rp ?? balance?.topup.min_rp ?? 10000);
	const maxRp = $derived(topupInfo?.max_rp ?? balance?.topup.max_rp ?? 10000000);

	const amountError = $derived.by(() => {
		const v = amountRp;
		if (v == null || v === 0) return null;
		if (!Number.isInteger(v)) return 'Nominal harus bilangan bulat';
		if (v < minRp) return `Minimum topup ${formatRp(minRp)}`;
		if (v > maxRp) return `Maksimum topup ${formatRp(maxRp)}`;
		return null;
	});

	const canSubmitTopup = $derived(amountRp != null && amountRp > 0 && !amountError && !creatingTopup);

	async function submitTopup() {
		if (!canSubmitTopup || amountRp == null) return;
		creatingTopup = true;
		try {
			// The request number goes on a confirmation step first: the admin matches the transfer
			// against it, so the user must see it.
			createdTopup = await deposit.createTopup(amountRp);
			loadTab('topups', true);
		} catch (e) {
			const body = e instanceof ApiError ? (e.body as { code?: string; message?: string } | null) : null;
			const pending = body?.code === 'too_many_pending';
			ui.toast(pending ? 'Permintaan tertunda terlalu banyak' : 'Gagal membuat topup', 'error', body?.message);
			if (pending) {
				showTopup = false;
				loadTab('topups', true);
			}
		} finally {
			creatingTopup = false;
		}
	}

	function openWhatsApp(t: TopupRequest) {
		const wa = balance?.topup.wa_contact;
		if (!wa) {
			ui.toast('Nomor WhatsApp admin tidak tersedia', 'error');
			return;
		}
		const text = encodeURIComponent(`Halo admin, saya mau topup Saldo Deposit #${t.id} sebesar ${formatRp(t.amount_rp)}.`);
		window.open(`https://wa.me/${wa}?text=${text}`, '_blank');
	}

	function openCreatedWhatsApp() {
		const link = createdTopup?.wa_link;
		if (!link) return;
		window.open(link, '_blank');
		showTopup = false;
	}

	function toggleDetail(id: number) {
		if (openDetails.has(id)) openDetails.delete(id);
		else openDetails.add(id);
	}

	const TOPUP_STATUS: Record<TopupStatus, { label: string; class: string }> = {
		pending: { label: 'Menunggu konfirmasi', class: 'text-yellow-700 dark:text-yellow-400 border-yellow-500' },
		paid: { label: 'Berhasil', class: 'text-green-700 dark:text-green-400 border-green-500' },
		rejected: { label: 'Ditolak', class: 'text-red-600 dark:text-red-400 border-red-500' }
	};
	const LEDGER_LABEL: Record<LedgerType, string> = { topup: 'Topup', bonus: 'Bonus', spend: 'Pertanyaan', adjust: 'Koreksi admin' };
	const LEDGER_ICON = { topup: IconTopup, bonus: IconGift, spend: IconSpend, adjust: IconAdjust };

	// Shadow-accounting rows during the billing trial move no money: hide them.
	const visibleLedger = $derived(ledger.filter((l) => l.delta_mrp !== 0));

	/** "1–9 Des 2026" for the usage window. `to` is the exclusive end (next midnight), so step back 1 ms. */
	function usagePeriod(from: string, to: string) {
		const a = new Date(from);
		const b = new Date(new Date(to).getTime() - 1);
		if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return '';
		const tz = { timeZone: 'Asia/Jakarta' } as const;
		const full = (d: Date) => d.toLocaleDateString('id-ID', { ...tz, day: 'numeric', month: 'short', year: 'numeric' });
		const sameMonth =
			a.toLocaleDateString('en-CA', { ...tz, year: 'numeric', month: '2-digit' }) === b.toLocaleDateString('en-CA', { ...tz, year: 'numeric', month: '2-digit' });
		if (full(a) === full(b)) return full(a);
		return sameMonth ? `${a.toLocaleDateString('id-ID', { ...tz, day: 'numeric' })}–${full(b)}` : `${full(a)} – ${full(b)}`;
	}

	function formatDateTime(iso: string) {
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return '';
		return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
	}
	function formatResetAt(iso: string) {
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return '';
		return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
	}

	const card = 'rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800';
	const empty = 'py-10 text-center text-base text-secondary dark:text-gray-400';
	const muted = 'text-sm text-secondary dark:text-gray-400';
</script>

<Seo title="Saldo Deposit" path="/saldo" noindex />

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<div class="shrink-0 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
		<div class="flex items-center gap-3">
			<button aria-label="Kembali" onclick={() => goBack('/')} class="flex cursor-pointer items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconBack class="h-6 w-6 text-black dark:text-white" />
			</button>
			<h1 class="text-lg font-semibold text-black dark:text-white">Saldo Deposit</h1>
		</div>
	</div>

	{#if auth.isAuthenticated}
		<div class="flex-1 space-y-4 overflow-y-auto px-4 py-4">
			{#if loadingBalance}
				<div class="flex justify-center py-10"><IconLoading class="h-8 w-8 animate-spin text-[#bf9638] dark:text-yellow-400" /></div>
			{:else if balanceFailed}
				<div class="rounded-2xl border border-gray-200 p-4 text-center dark:border-gray-700">
					<p class="text-red-500 dark:text-red-400">Gagal memuat saldo</p>
					<button onclick={fetchBalance} class="mt-3 {btn.base} {btn.outline}">Coba Lagi</button>
				</div>
			{:else if balance?.free_tier}
				<!-- The model is free right now, so no balance UI at all. -->
				<div class="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 dark:border-green-900/40 dark:bg-green-900/20">
					<IconGift class="h-6 w-6 shrink-0 text-green-700 dark:text-green-400" />
					<div>
						<p class="text-base font-semibold text-green-800 dark:text-green-300">Semua pertanyaan gratis</p>
						<p class="mt-0.5 text-sm text-green-700 dark:text-green-400">Saat ini bertanya tidak dikenai biaya sama sekali.</p>
					</div>
				</div>
			{:else if balance}
				<div class="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
					<p class={muted}>Saldo Anda</p>
					<p class="mt-0.5 text-3xl font-bold text-black dark:text-white">{formatRp(balance.balance_rp)}</p>
					<p class="mt-1 {muted}">Cukup untuk ±{balance.estimate.questions_left} pertanyaan lagi</p>

					<div class="mt-3 space-y-1 border-t border-gray-100 pt-3 dark:border-gray-700">
						<div class="flex items-center gap-2 text-sm">
							<IconGift class="h-4 w-4 shrink-0 text-primary dark:text-yellow-400" />
							<span class="text-gray-700 dark:text-gray-300">Jatah gratis hari ini: {balance.free.remaining}/{balance.free.limit}</span>
						</div>
						{#if balance.free.remaining <= 0}
							<p class="pl-6 {muted}">Kembali {formatResetAt(balance.free.reset_at)}</p>
						{/if}
					</div>

					{#if balance.low_balance}
						<div class="mt-3 flex items-start gap-2 rounded-xl border border-yellow-100 bg-yellow-50 px-3 py-2.5 dark:border-yellow-900/40 dark:bg-yellow-900/20">
							<IconAlert class="mt-0.5 h-4 w-4 shrink-0 text-yellow-700 dark:text-yellow-400" />
							<p class="text-sm text-yellow-800 dark:text-yellow-300">Saldo menipis. Jawaban sementara dalam mode hemat (tanpa ringkasan bab).</p>
						</div>
					{/if}

					<button
						onclick={openTopup}
						class="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#bf9638] px-4 py-3 text-base font-medium text-black transition-opacity hover:opacity-90"
					>
						<IconPlus class="h-5 w-5" />
						Isi Saldo
					</button>
				</div>
			{/if}

			<div class="flex gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800" role="tablist">
				{#each TABS as t (t.key)}
					<button
						type="button"
						role="tab"
						aria-selected={tab === t.key}
						onclick={() => loadTab(t.key)}
						class="flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors {tab === t.key
							? 'bg-white text-black shadow-sm dark:bg-gray-700 dark:text-white'
							: 'text-secondary dark:text-gray-400'}"
					>
						{t.label}
					</button>
				{/each}
			</div>

			{#if loadingTabs.has(tab)}
				<div class="flex justify-center py-10"><IconLoading class="h-7 w-7 animate-spin text-[#bf9638] dark:text-yellow-400" /></div>
			{:else if failedTabs.has(tab)}
				<div class="py-10 text-center">
					<p class="text-red-500 dark:text-red-400">Gagal memuat riwayat</p>
					<button onclick={() => loadTab(tab, true)} class="mt-4 {btn.base} {btn.outline}">Coba Lagi</button>
				</div>
			{:else if tab === 'topups'}
				{#if !topups.length}
					<p class={empty}>Belum ada permintaan topup.</p>
				{:else}
					<div class="space-y-2">
						{#each topups as t (t.id)}
							<div class={card}>
								<div class="flex items-start justify-between gap-2">
									<div class="min-w-0">
										<p class="text-base font-semibold text-black dark:text-white">
											{formatRp(t.amount_rp)}
											<span class="text-sm font-normal text-secondary dark:text-gray-400">#{t.id}</span>
										</p>
										<p class="mt-0.5 {muted}">{formatDateTime(t.created_at)}</p>
									</div>
									<span class="shrink-0 rounded-full border px-2 py-0.5 text-sm font-medium {TOPUP_STATUS[t.status].class}">
										{TOPUP_STATUS[t.status].label}
									</span>
								</div>

								{#if t.status === 'paid' && t.credited_rp !== null && t.credited_rp !== t.amount_rp}
									<p class="mt-1.5 text-sm text-gray-700 dark:text-gray-300">Masuk ke saldo: <strong>{formatRp(t.credited_rp)}</strong></p>
								{/if}
								{#if t.rejected_reason}
									<p class="mt-1.5 text-sm text-red-600 dark:text-red-400">{t.rejected_reason}</p>
								{/if}

								{#if t.status === 'pending'}
									<button
										onclick={() => openWhatsApp(t)}
										class="mt-2 inline-flex items-center gap-1 rounded-full bg-green-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-green-700"
									>
										<IconWhatsapp class="h-4 w-4" />
										Buka WhatsApp
									</button>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			{:else if tab === 'ledger'}
				{#if !visibleLedger.length}
					<p class={empty}>Belum ada mutasi saldo.</p>
				{:else}
					<div class="space-y-2">
						{#each visibleLedger as l (l.id)}
							{@const Icon = LEDGER_ICON[l.type] ?? IconAdjust}
							<div class="flex items-start gap-3 {card}">
								<Icon class="mt-0.5 h-5 w-5 shrink-0 text-primary dark:text-yellow-400" />
								<div class="min-w-0 flex-1">
									<p class="text-base font-medium text-black dark:text-white">{LEDGER_LABEL[l.type] ?? l.type}</p>
									<p class="mt-0.5 {muted}">{formatDateTime(l.created_at)} · Saldo {formatRp(l.balance_after_rp)}</p>
									{#if l.note}<p class="mt-0.5 text-sm text-gray-700 dark:text-gray-300">{l.note}</p>{/if}
								</div>
								<p class="shrink-0 text-base font-semibold {l.delta_mrp > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}">
									{formatDeltaRp(l.delta_rp)}
								</p>
							</div>
						{/each}
					</div>
				{/if}
			{:else}
				<div>
					{#if usageSummary}
						<div class="mb-3 {card}">
							{#if usagePeriod(usageSummary.from, usageSummary.to)}
								<p class="mb-2 text-center {muted}">Periode {usagePeriod(usageSummary.from, usageSummary.to)}</p>
							{/if}
							<div class="grid grid-cols-3 gap-2 text-center">
								<div>
									<p class="text-lg font-semibold text-black dark:text-white">{usageSummary.questions}</p>
									<p class={muted}>Pertanyaan</p>
								</div>
								<div>
									<p class="text-lg font-semibold text-black dark:text-white">{usageSummary.free_questions}</p>
									<p class={muted}>Gratis</p>
								</div>
								<div>
									<p class="text-lg font-semibold text-black dark:text-white">{formatRp(usageSummary.spent_rp)}</p>
									<p class={muted}>Terpakai</p>
								</div>
							</div>
							{#if usageSummary.cache_saving_rp > 0}
								<p class="mt-2 border-t border-gray-100 pt-2 text-sm text-green-700 dark:border-gray-700 dark:text-green-400">
									Cache menghemat {formatRp(usageSummary.cache_saving_rp)} untuk Anda.
								</p>
							{/if}
						</div>
					{/if}

					{#if !usage.length}
						<p class={empty}>Belum ada pemakaian di periode ini.</p>
					{:else}
						<div class="space-y-2">
							{#each usage as u (u.message_id)}
								<div class={card}>
									<div class="flex items-start justify-between gap-2">
										<div class="min-w-0 flex-1">
											<p class="text-base break-words text-black dark:text-white">{u.question || 'Pertanyaan tidak tersedia'}</p>
											<p class="mt-0.5 {muted}">{formatDateTime(u.created_at)}</p>
										</div>
										<span class="shrink-0 text-base font-semibold {u.source === 'free' ? 'text-green-600 dark:text-green-400' : 'text-black dark:text-white'}">
											{u.source === 'free' ? 'Gratis' : formatRp(u.cost_rp)}
										</span>
									</div>

									{#if u.detail}
										<button
											onclick={() => toggleDetail(u.message_id)}
											aria-expanded={openDetails.has(u.message_id)}
											class="mt-1.5 flex items-center gap-1 text-sm text-secondary transition-colors hover:text-primary dark:text-gray-400 dark:hover:text-yellow-400"
										>
											<IconChevron class="h-4 w-4 transition-transform {openDetails.has(u.message_id) ? 'rotate-180' : ''}" />
											Rincian
										</button>

										{#if openDetails.has(u.message_id)}
											<dl class="mt-2 space-y-1 border-t border-gray-100 pt-2 text-sm dark:border-gray-700">
												<div class="flex justify-between gap-2">
													<dt class="text-secondary dark:text-gray-400">Model</dt>
													<dd class="truncate text-gray-800 dark:text-gray-200">{u.detail.model}</dd>
												</div>
												<div class="flex justify-between gap-2">
													<dt class="text-secondary dark:text-gray-400">Token masuk</dt>
													<dd class="text-gray-800 dark:text-gray-200">
														{u.detail.input_tokens.toLocaleString('id-ID')}
														{#if u.detail.cached_input_tokens > 0}
															<span class="text-secondary dark:text-gray-400">({u.detail.cached_input_tokens.toLocaleString('id-ID')} dari cache)</span>
														{/if}
													</dd>
												</div>
												<div class="flex justify-between gap-2">
													<dt class="text-secondary dark:text-gray-400">Token keluar</dt>
													<dd class="text-gray-800 dark:text-gray-200">{u.detail.output_tokens.toLocaleString('id-ID')}</dd>
												</div>
											</dl>
										{/if}
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</div>

<Modal bind:open={showTopup} label={createdTopup ? 'Permintaan dibuat' : 'Isi Saldo'}>
	<div class="bg-white p-6 dark:bg-gray-900">
		{#if createdTopup}
			<h3 class="mb-1 text-lg font-semibold text-black dark:text-white">Permintaan dibuat</h3>
			<p class="mb-4 {muted}">Sebutkan nomor permintaan ini saat mengirim bukti transfer.</p>

			<div class="mb-4 rounded-xl border border-[#bf9638] bg-[#bf9638]/10 px-4 py-3 text-center">
				<p class={muted}>Nomor permintaan</p>
				<p class="text-2xl font-bold text-black dark:text-white">#{createdTopup.id}</p>
				<p class="mt-1 text-base font-medium text-gray-800 dark:text-gray-200">{formatRp(createdTopup.amount_rp)}</p>
			</div>

			{#if createdTopup.description_html || createdTopup.description_text}
				<div class="mb-3 rounded-xl border border-gray-200 p-3 text-sm text-gray-800 dark:border-gray-700 dark:text-gray-200">
					<RichText html={createdTopup.description_html} fallbackText={createdTopup.description_text} />
				</div>
			{/if}

			<p class={muted}>{createdTopup.instruction}</p>

			<div class="mt-6 flex justify-end gap-3">
				<button onclick={() => (showTopup = false)} class="{btn.base} {btn.outline}">Tutup</button>
				{#if createdTopup.wa_link}
					<button onclick={openCreatedWhatsApp} class="{btn.base} bg-green-600 text-white hover:bg-green-700">
						<IconWhatsapp class="h-4 w-4" />
						Buka WhatsApp
					</button>
				{/if}
			</div>
		{:else}
			<form novalidate onsubmit={(e) => (e.preventDefault(), submitTopup())}>
				<h3 class="mb-1 text-lg font-semibold text-black dark:text-white">Isi Saldo</h3>
				<p class="mb-4 {muted}">
					Nominal bebas, minimum {formatRp(minRp)}. Saldo masuk setelah admin memverifikasi bukti transfer di WhatsApp.
				</p>

				<!-- Payment details, maintained by admins in the CMS -->
				{#if loadingTopupInfo}
					<div class="py-4 text-center"><IconLoading class="inline-block h-6 w-6 animate-spin align-baseline text-[#bf9638] dark:text-yellow-400" /></div>
				{:else if topupInfo && (topupInfo.description_html || topupInfo.description_text)}
					<div class="mb-4 rounded-xl border border-gray-200 p-3 text-sm text-gray-800 dark:border-gray-700 dark:text-gray-200">
						<RichText html={topupInfo.description_html} fallbackText={topupInfo.description_text} />
						{#if topupInfo.wa_number}
							<p class="mt-2 border-t border-gray-100 pt-2 text-secondary dark:border-gray-700 dark:text-gray-400">WhatsApp admin: {topupInfo.wa_number}</p>
						{/if}
					</div>
				{/if}

				<div class="mb-3 grid grid-cols-4 gap-2">
					{#each QUICK_AMOUNTS as a (a)}
						<button
							type="button"
							onclick={() => (amountRp = a)}
							class="rounded-lg border px-2 py-2 text-sm font-medium transition-colors {amountRp === a
								? 'border-[#bf9638] bg-[#bf9638]/10 text-black dark:text-white'
								: 'border-gray-200 text-gray-800 dark:border-gray-700 dark:text-gray-200'}"
						>
							{(a / 1000).toLocaleString('id-ID')}rb
						</button>
					{/each}
				</div>

				<label for="topup-amount" class="mb-2 block font-medium text-black dark:text-white">Nominal (Rp)</label>
				<input
					id="topup-amount"
					bind:value={amountRp}
					type="number"
					inputmode="numeric"
					min={minRp}
					max={maxRp}
					placeholder="25000"
					aria-invalid={!!amountError}
					class="w-full rounded-lg border bg-white px-4 py-3 text-black focus:outline-none dark:bg-gray-800 dark:text-white {amountError
						? 'border-red-500'
						: 'border-gray-300 focus:border-[#bf9638] dark:border-gray-600'}"
				/>
				{#if amountError}<p class="mt-1.5 text-sm text-red-600 dark:text-red-400">{amountError}</p>{/if}

				<div class="mt-6 flex justify-end gap-3">
					<button type="button" onclick={() => (showTopup = false)} class="{btn.base} {btn.outline}">Batal</button>
					<button type="submit" disabled={!canSubmitTopup} class="{btn.base} bg-[#bf9638] text-black hover:opacity-90">
						{#if creatingTopup}<IconLoading class="h-5 w-5 animate-spin" />{/if}Buat Permintaan
					</button>
				</div>
			</form>
		{/if}
	</div>
</Modal>
