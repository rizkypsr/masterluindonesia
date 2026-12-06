/** Move a node to <body> (like Vue's Teleport) so fixed bars escape transformed/overflow parents. */
export function portal(node: HTMLElement, enabled = true) {
	const parent = node.parentNode;
	const next = node.nextSibling;
	const move = (on: boolean) => {
		if (on) document.body.appendChild(node);
		else if (parent) parent.insertBefore(node, next);
	};
	move(enabled);
	return {
		update(on: boolean) {
			move(on);
		},
		destroy() {
			node.remove();
		}
	};
}

const FOCUSABLE = 'button, [href], input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])';

/**
 * Dialog focus (as Nuxt UI's Reka dialogs): focus the first control inside on open, keep Tab
 * within the node, and give focus back to the element that opened it on close.
 */
export function focusTrap(node: HTMLElement) {
	const opener = document.activeElement as HTMLElement | null;
	const items = () => [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hasAttribute('disabled'));
	(items()[0] ?? node).focus({ preventScroll: true });
	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Tab') return;
		const list = items();
		if (!list.length) return e.preventDefault();
		const first = list[0];
		const last = list[list.length - 1];
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	}
	node.addEventListener('keydown', onkeydown);
	return {
		destroy() {
			node.removeEventListener('keydown', onkeydown);
			opener?.focus?.({ preventScroll: true });
		}
	};
}
