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
