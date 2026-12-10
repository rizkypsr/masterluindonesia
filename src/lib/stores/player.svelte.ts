// The Audio player: one episode at a time, shared by the episode list and the episode page, so it keeps
// playing while moving between them. The <audio> element lives in <AudioPlayer> (root layout).
import type { Audio2Detail } from "#lib/types/audio2.js";
import { shareLink, ui } from "./ui.svelte.js";

export interface PlayerEpisode {
  id: number;
  title: string;
  url: string;
  category: string;
  /** Audio episodes only (used to bookmark it); unset for an Ensiklopedia answer's audio. */
  categoryId?: number;
  /** From the API ("01:29:50"), shown until the MP3's metadata has loaded. */
  apiDuration: number;
  segments: { id: number; timestamp: number }[];
  /** Page the title links to and share opens (default /audio2/{id}). */
  href?: string;
}

const toSeconds = (duration: string | null | undefined) => {
  const parts = (duration ?? "").split(":").map(Number);
  return parts.length && parts.every(Number.isFinite)
    ? parts.reduce((t, n) => t * 60 + n, 0)
    : 0;
};

class AudioPlayer {
  episode = $state<PlayerEpisode | null>(null);
  isPlaying = $state(false);
  currentTime = $state(0);
  duration = $state(0);
  /** Big player (the old full controls) instead of the two-row mini player. */
  expanded = $state(false);
  el: HTMLAudioElement | null = null;
  #pendingSeek: number | null = null;

  get total() {
    return this.duration || this.episode?.apiDuration || 0;
  }

  /** Segment whose timestamp is the latest one at or before the playhead (null before anything played). */
  get activeSegmentId() {
    if (!this.episode || (!this.isPlaying && this.currentTime === 0))
      return null;
    let active: number | null = null;
    let best = -1;
    for (const s of this.episode.segments) {
      if (s.timestamp <= this.currentTime + 0.5 && s.timestamp >= best) {
        best = s.timestamp;
        active = s.id;
      }
    }
    return active;
  }

  isCurrent(id: number | string) {
    return this.episode != null && String(this.episode.id) === String(id);
  }

  /** Make `detail` the player's episode (paused). A no-op when it already is. */
  set(detail: Audio2Detail) {
    if (this.isCurrent(detail.episode.id)) return;
    this.#reset();
    this.episode = {
      id: detail.episode.id,
      title: detail.episode.title,
      url: detail.episode.url,
      category: detail.category.title,
      categoryId: detail.category.id,
      apiDuration: toSeconds(detail.episode.duration),
      segments: detail.callers.flatMap((c) =>
        c.segments.map((s) => ({ id: s.id, timestamp: s.timestamp })),
      ),
    };
  }

  /** Play something that is not an Audio episode (an Ensiklopedia answer's source audio). */
  setEpisode(ep: PlayerEpisode) {
    if (this.episode?.url === ep.url && this.episode.href === ep.href) return;
    this.#reset();
    this.episode = ep;
  }

  #reset() {
    this.el?.pause();
    this.el?.removeAttribute("src");
    this.#pendingSeek = null;
    this.currentTime = 0;
    this.duration = 0;
    this.isPlaying = false;
  }

  // The MP3 (often 20+ MB) is attached on the first play/seek: browsers may download all of it even
  // with preload="metadata".
  #source() {
    const el = this.el;
    if (!el || !this.episode) return null;
    if (el.getAttribute("src") !== this.episode.url) el.src = this.episode.url;
    return el;
  }

  async play() {
    const el = this.#source();
    if (!el) return;
    try {
      await el.play();
    } catch (e) {
      // Autoplay may be blocked until the user taps play; a pending seek still applies.
      console.warn("Audio play blocked", e);
    }
  }

  toggle() {
    const el = this.#source();
    if (!el) return;
    if (el.paused) this.play();
    else el.pause();
  }

  seek(seconds: number, autoplay = true) {
    const el = this.#source();
    if (!el) return;
    if (el.readyState >= 1) el.currentTime = seconds;
    else this.#pendingSeek = seconds;
    this.currentTime = seconds;
    if (autoplay) this.play();
  }

  skip(delta: number) {
    const el = this.#source();
    if (!el) return;
    const now = el.readyState >= 1 ? el.currentTime : this.currentTime;
    const next = Math.max(0, Math.min(now + delta, this.total || now + delta));
    this.seek(next, !el.paused);
  }

  close() {
    this.#reset();
    this.episode = null;
    this.expanded = false;
  }

  share() {
    const ep = this.episode;
    if (!ep) return;
    const url = new URL(ep.href ?? `/audio2/${ep.id}`, location.origin);
    const t = Math.floor(this.currentTime);
    if (t > 0) url.searchParams.set("t", String(t));
    const title = `${ep.category} - ${ep.title}`;
    shareLink(title, url.toString(), title);
  }

  // ---- <audio> events (wired in AudioPlayer.svelte) ----
  onLoadedMetadata() {
    if (!this.el) return;
    this.duration = this.el.duration;
    if (this.#pendingSeek != null) {
      this.el.currentTime = this.#pendingSeek;
      this.#pendingSeek = null;
    }
  }

  /** The MP3 failed (gone, offline, unsupported): say so, and drop it so the next tap loads it again. */
  onError() {
    const el = this.el;
    if (
      !el?.getAttribute("src") ||
      el.error?.code === MediaError.MEDIA_ERR_ABORTED
    )
      return;
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    ui.toast(
      "Gagal memutar audio",
      "error",
      offline
        ? "Tidak ada koneksi internet. Periksa koneksi lalu tekan putar lagi."
        : el.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
          ? "File audio tidak tersedia atau tidak didukung perangkat ini."
          : "Audio terputus saat dimuat. Tekan putar untuk mencoba lagi.",
    );
    el.removeAttribute("src");
    el.load();
    this.isPlaying = false;
  }
}

export const player = new AudioPlayer();

/** "75" → "01:15", "3725" → "1:02:05" */
export const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};
