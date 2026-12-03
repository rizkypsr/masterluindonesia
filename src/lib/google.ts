// Google Identity Services loader (ID-token / credential flow).
declare global {
	interface Window {
		google?: {
			accounts: {
				id: {
					initialize: (config: Record<string, unknown>) => void;
					renderButton: (element: HTMLElement, config: Record<string, unknown>) => void;
					prompt: () => void;
				};
			};
		};
	}
}

let loading: Promise<void> | null = null;

export function loadGoogleScript(): Promise<void> {
	if (window.google?.accounts) return Promise.resolve();
	loading ??= new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = 'https://accounts.google.com/gsi/client';
		script.async = true;
		script.defer = true;
		script.onload = () => resolve();
		script.onerror = () => {
			loading = null;
			reject(new Error('Failed to load Google Sign-In'));
		};
		document.head.appendChild(script);
	});
	return loading;
}

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
