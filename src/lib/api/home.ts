// Beranda (home) tabs. Same endpoints and JSON as the old Laravel API the Nuxt app used
// (old.mpermai.my.id): /app/media, /unduh, /contact. Books come from the Rust books API.
import { api } from './client';
import type { Book } from './books';

export interface MediaItem {
	id: number;
	name: string;
	url: string;
	seq: number;
}

export interface UnduhItem {
	id: number;
	unduh_category_id: number;
	title: string;
	is_pdf: number;
	cover: string;
	url: string | null;
	link_url: string | null;
	seq: number;
}

export interface UnduhSub {
	id: number;
	title: string;
	unduh: UnduhItem[];
}

export interface UnduhCategory {
	id: number;
	title: string;
	sub: UnduhSub[];
}

export interface ContactDetail {
	id: number;
	name: string;
	address: string;
	telp: string;
	email: string;
	website: string;
	maps: string;
}

export interface ContactCity {
	city: string;
	detail: ContactDetail[];
}

export interface ContactCountry {
	flag: string;
	country: string;
	contact: ContactCity[];
}

const bySeq = <T extends { seq: number | null }>(a: T, b: T) => (a.seq ?? 0) - (b.seq ?? 0);

/** Home carousel images, by seq. */
export const fetchHomeMedia = async () => ((await api<MediaItem[] | null>('/app/media')) ?? []).sort(bySeq);

/** "Koleksi Buku": the 8 newest books (Nuxt /bookspaginate?page=1), shown by seq. */
export const fetchLatestBooks = async () =>
	((await api<Book[] | null>('/books/paginate', { query: { paginate: 8, page: 1 } })) ?? []).sort(bySeq);

export const fetchUnduh = async () => (await api<UnduhCategory[] | null>('/unduh')) ?? [];

export const fetchContacts = async () => (await api<ContactCountry[] | null>('/contact')) ?? [];
