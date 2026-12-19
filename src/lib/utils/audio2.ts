import { ApiError } from "#lib/api/client.js";
import type {
  Audio2EpisodesData,
  Audio2TimelineData,
} from "#lib/types/audio2.js";

/** Why a request of the Audio menu failed, in words the user can act on (never the server's raw message). */
export const audio2ErrorHint = (e: unknown) => {
  if (typeof navigator !== "undefined" && !navigator.onLine)
    return "Tidak ada koneksi internet. Periksa koneksi lalu coba lagi.";
  if (!(e instanceof ApiError))
    return "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.";
  if (e.status === 404)
    return "Data tidak ditemukan. Mungkin sudah dihapus atau tautannya salah.";
  if (e.status === 429)
    return "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.";
  if (e.status >= 500)
    return "Server sedang bermasalah. Coba lagi beberapa saat lagi.";
  return "Terjadi kesalahan saat memuat data. Coba lagi.";
};

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const audio2MonthLabel = (month: number | null) =>
  month == null ? "Tanpa bulan" : (MONTHS[month - 1] ?? String(month));

export const audio2YearLabel = (year: number | null) =>
  year == null ? "Tanpa tahun" : String(year);

/** "2020-01-03" → "3 Jan 2020" */
export const audio2FormatDate = (iso: string | null | undefined) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
};

/** "00:41:20" → "41:20", "01:01:09" → "1:01:09". */
export const audio2ShortDuration = (duration: string | null | undefined) => {
  if (!duration) return "";
  return duration.startsWith("00:")
    ? duration.slice(3)
    : duration.replace(/^0(\d:)/, "$1");
};

export const periodLabel = (
  month: number | null | undefined,
  year: number | null | undefined,
) => {
  if (year === null) return "Tanpa tahun";
  if (month == null) return audio2YearLabel(year ?? null);
  return `${audio2MonthLabel(month)} ${year}`;
};

/** URL of the Audio 2 detail, optionally seeking to a segment. */
export const audio2DetailHref = (
  episodeId: number | string,
  opts: {
    timestamp?: number | null;
    segmentId?: number | string | null;
    only?: boolean;
  } = {},
) => {
  const q = new URLSearchParams();
  if (opts.timestamp != null) q.set("t", String(opts.timestamp));
  if (opts.segmentId != null && opts.segmentId !== "")
    q.set("segment", String(opts.segmentId));
  if (opts.only) q.set("only", "1");
  const qs = q.toString();
  return `/audio2/${episodeId}${qs ? `?${qs}` : ""}`;
};

/** Detail URL for a search row that belongs to Audio 2, else null. */
export const audio2SearchResultHref = (item: {
  type: string;
  header_id: string | number;
  id: number;
  timestamp?: number;
  audio_source?: string;
  audio2?: { id: number } | null;
}) => {
  const type = item.type.toLowerCase();
  if (type === "audio2")
    return audio2DetailHref(item.header_id, {
      timestamp: item.timestamp,
      segmentId: item.id,
    });
  if (
    (type === "topic1" || type === "topik1") &&
    item.audio_source === "audio2"
  ) {
    // Keyed by audio2_segment id, same as type "audio2".
    return audio2DetailHref(item.audio2?.id ?? item.header_id, {
      timestamp: item.timestamp,
      segmentId: item.id,
    });
  }
  return null;
};

// ---- Ordering: the API lists newest first; the UI shows oldest first, undated groups last. ----
const ascNullsLast = (a: number | null, b: number | null) =>
  a == null ? (b == null ? 0 : 1) : b == null ? -1 : a - b;
const byAiredOn = (
  a: { aired_on: string | null },
  b: { aired_on: string | null },
) =>
  !a.aired_on
    ? b.aired_on
      ? 1
      : 0
    : !b.aired_on
      ? -1
      : a.aired_on.localeCompare(b.aired_on);

function sortMonthGroups<E extends { aired_on: string | null }>(
  months: { month: number | null; episodes: E[] }[],
) {
  return [...months]
    .sort((a, b) => ascNullsLast(a.month, b.month))
    .map((m) => ({ ...m, episodes: [...m.episodes].sort(byAiredOn) }));
}

export function sortEpisodesData(data: Audio2EpisodesData): Audio2EpisodesData {
  return {
    ...data,
    years: [...data.years]
      .sort((a, b) => ascNullsLast(a.year, b.year))
      .map((y) => ({ ...y, months: sortMonthGroups(y.months) })),
  };
}

export function sortTimelineData(data: Audio2TimelineData): Audio2TimelineData {
  return {
    ...data,
    years: [...data.years]
      .sort((a, b) => ascNullsLast(a.year, b.year))
      .map((y) => ({ ...y, months: [...y.months].sort((a, b) => a - b) })),
    months: sortMonthGroups(data.months),
  };
}

// ---- Transcript text helpers ----
/** HTML → plain text, keeping breaks between paragraphs so words don't run together. */
export const plainText = (html: string) => {
  if (typeof DOMParser === "undefined") {
    // Prerender (no DOM): strip tags and decode the common entities.
    return html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/[ \t]*\n[ \t]*/g, "\n")
      .replace(/\n{3,}/g, "\n\n");
  }
  const spaced = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "$&\n");
  const doc = new DOMParser().parseFromString(spaced, "text/html");
  return (doc.body.textContent || "")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
};

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Highlight a keyword inside text nodes only, keeping the CMS markup. A keyword under 3 characters
 *  (a number) is marked as a whole word only: `54`, not part of 540. */
export const highlightHtml = (html: string, keyword: string) => {
  const q = keyword.trim();
  if (!q) return html;
  const container = document.createElement("div");
  container.innerHTML = html;
  const edge = q.length < 3 ? "\\b" : "";
  const regex = new RegExp(`(${edge}${escapeRegExp(q)}${edge})`, "gi");
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || "";
      regex.lastIndex = 0;
      if (!regex.test(text)) return;
      regex.lastIndex = 0;
      const span = document.createElement("span");
      span.innerHTML = escapeHtml(text).replace(
        regex,
        '<mark class="bg-yellow-300 text-black">$1</mark>',
      );
      node.parentNode?.replaceChild(span, node);
    } else if (
      node.nodeType === Node.ELEMENT_NODE &&
      (node as Element).tagName !== "MARK"
    ) {
      Array.from(node.childNodes).forEach(walk);
    }
  };
  walk(container);
  return container.innerHTML;
};

/** Plain-text highlight (escapes first). */
export const highlightText = (text: string, keyword: string) =>
  highlightHtml(escapeHtml(text), keyword);
