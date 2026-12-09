// Saldo Deposit (`/deposit/*`), port of the Nuxt useDepositApi composable.
// Money comes in two shapes on every field: `_mrp` (milli-rupiah, full precision, for arithmetic)
// and `_rp` (whole rupiah, floored, for display).
import { api } from '#lib/api/client.js';

export interface FreeQuota {
	limit: number;
	used: number;
	remaining: number;
	/** ISO-8601, next midnight Jakarta time. */
	reset_at: string;
}

export interface DepositBalance {
	/** May be slightly negative: charging happens after the answer. */
	balance_mrp: number;
	balance_rp: number;
	free: FreeQuota;
	estimate: { typical_cost_mrp: number; questions_left: number };
	/** Below Rp250: chat still answers, in cheap mode. */
	low_balance: boolean;
	/** The AI model is free right now: nothing is charged, hide the balance UI. */
	free_tier: boolean;
	topup: { min_rp: number; max_rp: number; wa_contact: string | null };
}

/** Payment instructions, maintained by admins in the CMS. */
export interface TopupInfo {
	wa_number: string | null;
	wa_link: string | null;
	/** Server-sanitized HTML. */
	description_html: string;
	description_text: string;
	min_rp: number;
	max_rp: number;
	updated_at: string;
}

export type TopupStatus = 'pending' | 'paid' | 'rejected';

export interface TopupRequest {
	id: number;
	amount_mrp: number;
	amount_rp: number;
	/** What actually landed in the balance; may differ from `amount_*`. */
	credited_mrp: number | null;
	credited_rp: number | null;
	status: TopupStatus;
	rejected_reason: string | null;
	paid_at: string | null;
	created_at: string;
}

export interface TopupCreated {
	id: number;
	amount_mrp: number;
	amount_rp: number;
	status: TopupStatus;
	created_at: string;
	wa_contact: string | null;
	/** Null when the admin WhatsApp number isn't configured; show `instruction`. */
	wa_link: string | null;
	description_html: string;
	description_text: string;
	instruction: string;
}

export type LedgerType = 'topup' | 'bonus' | 'spend' | 'adjust';

export interface LedgerEntry {
	id: number;
	type: LedgerType;
	delta_mrp: number;
	delta_rp: number;
	balance_after_mrp: number;
	balance_after_rp: number;
	message_id: number | null;
	topup_id: number | null;
	/** Mandatory to display on `adjust` rows. */
	note: string | null;
	created_at: string;
}

export interface UsageItem {
	message_id: number;
	conversation_id: number;
	created_at: string;
	question: string | null;
	source: 'free' | 'balance';
	cost_mrp: number;
	cost_rp: number;
	balance_after_mrp: number | null;
	note: string | null;
	/** Null for free questions. `input_tokens` already includes the cached ones. */
	detail: { model: string; input_tokens: number; cached_input_tokens: number; output_tokens: number } | null;
}

export interface UsageSummary {
	from: string;
	to: string;
	questions: number;
	free_questions: number;
	paid_questions: number;
	spent_mrp: number;
	spent_rp: number;
	avg_cost_mrp: number;
	cache_saving_mrp: number;
	cache_saving_rp: number;
}

interface Paginated<T> {
	items: T[];
	page: number;
	page_size: number;
	total: number;
}

/** Whole rupiah for display, e.g. `Rp25.000` / `-Rp20`. */
export function formatRp(rp: number): string {
	return `${rp < 0 ? '-' : ''}Rp${Math.abs(rp).toLocaleString('id-ID')}`;
}

/** A ledger delta with an explicit sign, e.g. `+Rp25.000`. */
export function formatDeltaRp(rp: number): string {
	return `${rp > 0 ? '+' : ''}${formatRp(rp)}`;
}

const page = (page: number, size: number) => ({ page, page_size: size });

export const deposit = {
	balance: () => api<DepositBalance>('/deposit/balance'),
	topupInfo: () => api<TopupInfo>('/deposit/topup-info'),
	/** A pending topup; the balance only moves once an admin verifies the transfer. */
	createTopup: (amountRp: number) => api<TopupCreated>('/deposit/topup', { method: 'POST', body: { amount_rp: amountRp } }),
	topups: (p = 1, size = 20) => api<Paginated<TopupRequest>>('/deposit/topups', { query: page(p, size) }),
	ledger: (p = 1, size = 20) => api<Paginated<LedgerEntry>>('/deposit/ledger', { query: page(p, size) }),
	usage: (p = 1, size = 20) => api<Paginated<UsageItem> & { summary: UsageSummary }>('/deposit/usage', { query: page(p, size) })
};
