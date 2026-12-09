// In-app back navigation. `document.referrer` never changes in an SPA after the first load, so it
// cannot tell whether the previous history entry is a page of this app. The root layout counts
// how deep the user is inside the app instead (Nuxt kept a similar navigation-history list).
import { goto, type afterNavigate } from '$app/navigation';

type AfterNavigate = Parameters<Parameters<typeof afterNavigate>[0]>[0];

let depth = 0;
let replacing = false;

/** Called from the root layout's afterNavigate. */
export function trackNavigation(nav: AfterNavigate) {
	if (replacing) replacing = false;
	else if (nav.type === 'enter') depth = 0;
	else if (nav.type === 'popstate') depth = Math.max(0, depth + (nav.delta ?? -1));
	else if (nav.from) depth++;
}

/** Back to the previous page of the app; opened directly (or after a reload), go to `fallback`. */
export function goBack(fallback = '/') {
	if (depth > 0) history.back();
	else goto(fallback);
}

/** Changes the current URL (e.g. `?q=`) in place: no new history entry, back still leaves the page. */
export function replaceUrl(url: URL) {
	replacing = true;
	return goto(url, { replace: true, reset: false }).finally(() => (replacing = false));
}
