// YouTube IFrame API, loaded once. Used so a subtitle click can seek the player.
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface YTPlayer {
	seekTo(seconds: number, allowSeekAhead: boolean): void;
	playVideo(): void;
	pauseVideo(): void;
	getCurrentTime(): number;
	destroy(): void;
}

declare global {
	interface Window {
		YT?: any;
		onYouTubeIframeAPIReady?: () => void;
	}
}

let loading: Promise<any> | null = null;

export function loadYouTubeApi(): Promise<any> {
	if (window.YT?.Player) return Promise.resolve(window.YT);
	loading ??= new Promise((resolve, reject) => {
		const prev = window.onYouTubeIframeAPIReady;
		window.onYouTubeIframeAPIReady = () => {
			prev?.();
			resolve(window.YT);
		};
		const s = document.createElement('script');
		s.src = 'https://www.youtube.com/iframe_api';
		s.async = true;
		s.onerror = () => {
			loading = null;
			reject(new Error('YouTube API failed to load'));
		};
		document.head.appendChild(s);
	});
	return loading;
}
