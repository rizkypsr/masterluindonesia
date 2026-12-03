// Light / dark, like the Nuxt app (default light). Applied before paint by the script in app.html.
export type Theme = 'light' | 'dark';

function read(): Theme {
	try {
		return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
	} catch {
		return 'light';
	}
}

class ThemeStore {
	theme = $state<Theme>(read());

	get isDark() {
		return this.theme === 'dark';
	}

	set(theme: Theme) {
		this.theme = theme;
		try {
			localStorage.setItem('theme', theme);
		} catch {
			// storage blocked
		}
		document.documentElement.classList.toggle('dark', theme === 'dark');
	}

	toggle() {
		this.set(this.isDark ? 'light' : 'dark');
	}
}

export const theme = new ThemeStore();
