import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://deordtfjjwvqhdkajdip.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_kDIBfWhXrvf5yR__xXB3aQ_FoUEmbEk';

export const NATIVE_SCHEME = 'com.peladafc.app';
export const NATIVE_AUTH_REDIRECT = `${NATIVE_SCHEME}://auth/callback`;

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    flowType: 'pkce',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function startGoogleOAuth() {
  const native = isNativeApp();
  const redirectTo = native ? NATIVE_AUTH_REDIRECT : window.location.origin;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: native,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    throw error;
  }

  if (native && data?.url) {
    await Browser.open({
      url: data.url,
      presentationStyle: 'popover',
    });
  }

  return data;
}

export async function handleIncomingAppUrl(rawUrl) {
  if (!rawUrl) return { type: 'ignored' };

  try {
    const parsed = new URL(rawUrl);

    // Check for invite code in deep link: com.peladafc.app://convite/PFC1234 or ?convite=PFC1234
    const queryInvite = parsed.searchParams.get('convite') || parsed.searchParams.get('codigo');
    if (queryInvite) {
      return { type: 'invite', code: queryInvite.trim().toUpperCase() };
    }
    if (parsed.host === 'convite' && parsed.pathname.replace(/^\/+/, '')) {
      return { type: 'invite', code: parsed.pathname.replace(/^\/+/, '').trim().toUpperCase() };
    }

    // Handle OAuth PKCE callback: com.peladafc.app://auth/callback?code=...
    const code = parsed.searchParams.get('code');
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (isNativeApp()) {
        Browser.close().catch(() => {});
      }
      if (error) return { type: 'error', error: error.message };
      return { type: 'auth' };
    }

    // Handle implicit hash tokens fallback (#access_token=...&refresh_token=...)
    const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');
    if (accessToken && refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (isNativeApp()) {
        Browser.close().catch(() => {});
      }
      if (error) return { type: 'error', error: error.message };
      return { type: 'auth' };
    }

    const oauthError =
      parsed.searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      parsed.searchParams.get('error');
    if (oauthError) {
      if (isNativeApp()) {
        Browser.close().catch(() => {});
      }
      return { type: 'error', error: decodeURIComponent(oauthError.replace(/\+/g, ' ')) };
    }
  } catch {
    return { type: 'ignored' };
  }

  return { type: 'ignored' };
}
