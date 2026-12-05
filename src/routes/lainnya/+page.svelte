<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { onMount, tick } from 'svelte';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { theme } from '#lib/stores/theme.svelte.js';
	import { GOOGLE_CLIENT_ID, loadGoogleScript } from '#lib/google.js';
	import IconAccount from '~icons/mdi/account-circle';
	import IconNight from '~icons/mdi/weather-night';
	import IconSun from '~icons/mdi/white-balance-sunny';
	import IconChevron from '~icons/mdi/chevron-right';
	import IconLogout from '~icons/mdi/logout';
	import IconGoogle from '~icons/material-icon-theme/google';

	let isLoading = $state(false);
	let error = $state<string | null>(null);
	let googleBtnEl = $state<HTMLElement | null>(null);
	let gisReady = $state(false);
	let gisFailed = $state(false);

	onMount(async () => {
		// 1. Load the user when only the token is stored (after a reload).
		await auth.ensureSession();
		// 2. Google Sign-In, ID-token (credential) flow: the backend verifies the ID token with Google.
		await initGoogle();
	});

	async function initGoogle() {
		gisFailed = false;
		try {
			await loadGoogleScript();
			if (window.google) {
				window.google.accounts.id.initialize({
					client_id: GOOGLE_CLIENT_ID,
					callback: handleCredentialResponse,
					auto_select: false
				});
				gisReady = true;
			}
		} catch (e) {
			console.error('[Lainnya] Failed to load Google Sign-In SDK:', e);
			gisFailed = true;
		}
	}

	/**
	 * Google's official button, rendered invisibly (opacity ~0) on top of our own button. The GIS
	 * button lives in a cross-origin iframe whose white background can't be styled, so it only
	 * catches the click; the account chooser popup works normally.
	 * Re-renders whenever the login section (re)appears, e.g. after a logout.
	 */
	$effect(() => {
		const el = googleBtnEl;
		if (!gisReady || !el || auth.isAuthenticated) return;
		tick().then(() => {
			el.innerHTML = '';
			window.google?.accounts.id.renderButton(el, {
				type: 'standard',
				theme: 'outline',
				size: 'large',
				text: 'signin_with',
				shape: 'pill',
				logo_alignment: 'center',
				width: Math.min(el.clientWidth || 320, 400)
			});
		});
	});

	async function handleCredentialResponse(response: { credential?: string; error?: string }) {
		if (response.error || !response.credential) {
			error = 'Login Google gagal, coba lagi';
			return;
		}
		isLoading = true;
		error = null;
		try {
			await auth.loginWithGoogle(response.credential);
		} catch (e) {
			// 400 (missing token) / 401 (invalid, expired, wrong audience) / 403 (disabled) → generic message.
			error = 'Login Google gagal, coba lagi';
			console.error('[Lainnya] Google login failed:', e);
		} finally {
			isLoading = false;
		}
	}
</script>

<Seo title="Pengaturan" path="/lainnya" />

{#snippet menuLink(href: string, label: string)}
	<a {href} class="flex items-center justify-between py-1">
		<span class="font-medium text-black dark:text-white">{label}</span>
		<IconChevron class="h-9 w-9 text-black dark:text-white" />
	</a>
{/snippet}

<div class="h-full overflow-y-auto bg-white dark:bg-gray-900">
	<!-- Header -->
	<div
		class="bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 px-4 py-5 shadow-md dark:from-gray-800 dark:via-gray-700 dark:to-gray-800"
	>
		<h1 class="text-black dark:text-white">Pengaturan</h1>
	</div>

	<!-- Content -->
	<div class="px-6 py-6">
		<!-- User (when logged in) -->
		{#if auth.isAuthenticated && auth.user}
			<div class="mb-4 border-b border-gray-300 py-3 dark:border-gray-600">
				<div class="flex items-center gap-3">
					<IconAccount class="h-10 w-10 text-primary dark:text-yellow-400" />
					<div class="flex-1">
						<p class="text-lg font-semibold text-black dark:text-white">{auth.user.name}</p>
						<p class="text-sm text-gray-500 dark:text-gray-400">{auth.user.email}</p>
					</div>
				</div>
			</div>
		{/if}

		<div class="space-y-1">
			<!-- Mode Tema -->
			<div class="flex items-center justify-between py-2">
				<span class="font-medium text-black dark:text-white">Mode Tema</span>
				<button
					onclick={() => theme.toggle()}
					class="flex items-center gap-2 rounded-full border border-gray-300 bg-white px-3 py-1.5 dark:border-gray-600 dark:bg-gray-800"
				>
					<span class="text-sm text-gray-700 dark:text-gray-300">{theme.isDark ? 'Dark' : 'Light'}</span>
					{#if theme.isDark}
						<IconNight class="h-5 w-5 text-gray-700 dark:text-gray-300" />
					{:else}
						<IconSun class="h-5 w-5 text-gray-700 dark:text-gray-300" />
					{/if}
				</button>
			</div>

			{@render menuLink('/article-history', 'Riwayat Artikel')}
			{@render menuLink('/bookmark', 'Bookmark')}
			{@render menuLink('/ai-voice-guide', 'Panduan Suara AI')}
			{#if auth.isAuthenticated}{@render menuLink('/saldo', 'Saldo Deposit')}{/if}
			{#if auth.isAdmin}
				{@render menuLink('/chat-faq-manager', 'Chat FAQ')}
				{@render menuLink('/chat-admin-queue', 'Antrian Jawaban')}
			{/if}

			{#if !auth.isAuthenticated}
				<!-- Our button, with the real (invisible) Google button stacked on top to catch the click. -->
				<div class="py-2">
					<div class="relative h-11 w-full">
						<div
							class="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800"
						>
							<IconGoogle class="h-5 w-5 text-[#4285F4]" />
							<span class="font-medium text-black dark:text-white">Masuk dengan Google</span>
						</div>
						<div bind:this={googleBtnEl} class="absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.001]"></div>
					</div>
					{#if isLoading}
						<p class="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">Memproses...</p>
					{/if}
					{#if gisFailed}
						<p class="mt-2 text-center text-sm text-red-500 dark:text-red-400">
							Login Google tidak bisa dimuat.
							<button onclick={initGoogle} class="font-medium underline">Coba lagi</button>
						</p>
					{/if}
				</div>
			{:else}
				<button onclick={() => auth.logout()} class="flex w-full items-center justify-between py-1">
					<span class="font-medium text-red-600 dark:text-red-400">Keluar</span>
					<IconLogout class="h-6 w-6 text-red-600 dark:text-red-400" />
				</button>
			{/if}

			{#if error}
				<p class="mt-2 text-sm text-red-500 dark:text-red-400">{error}</p>
			{/if}
		</div>
	</div>
</div>
