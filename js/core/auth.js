import { AUTH_CONFIG } from './authConfig.js?v=1';

const SUPABASE_ESM_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/+esm';

export function isAuthConfigured() {
  const url = String(AUTH_CONFIG.SUPABASE_URL || '').trim();
  const key = String(AUTH_CONFIG.SUPABASE_ANON_KEY || '').trim();
  return /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url) && key.length > 20;
}

export function getSafeAvatarUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

export function escapeAuthHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function csvSafeCell(val) {
  const s = String(val ?? '');
  const trimmed = s.replace(/^[\t\r\n ]+/, '');
  const needsPrefix = /^[=+\-@\t\r]/.test(trimmed);
  const safe = needsPrefix ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildUsersCsv(profiles) {
  const headers = ['Name', 'Email', 'Phone', 'Provider', 'Email Opt-In', 'Sign-In Count', 'Last Sign-In', 'Created At'];
  const lines = [headers.map(csvSafeCell).join(',')];
  for (const p of profiles || []) {
    lines.push([
      p.full_name || '',
      p.email || '',
      p.phone || '',
      p.provider || '',
      p.email_opt_in ? 'Yes' : 'No',
      p.sign_in_count ?? 1,
      p.last_sign_in_at || '',
      p.created_at || '',
    ].map(csvSafeCell).join(','));
  }
  return lines.join('\r\n');
}

function getRedirectUrl() {
  if (AUTH_CONFIG.REDIRECT_URL) return AUTH_CONFIG.REDIRECT_URL;
  return `${window.location.origin}${window.location.pathname}`;
}

export class PhymulationAuth {
  constructor({ onChange, onError } = {}) {
    this.onChange = typeof onChange === 'function' ? onChange : () => {};
    this.onError = typeof onError === 'function' ? onError : () => {};
    this.client = null;
    this.user = null;
    this.profile = null;
    this.configured = isAuthConfigured();
    this.loading = false;
    this._initPromise = null;
    this._loggedThisSession = false;
  }

  async init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = this._doInit();
    return this._initPromise;
  }

  async _doInit() {
    if (!this.configured) {
      this._emit();
      return;
    }
    this.loading = true;
    this._emit();
    try {
      const mod = await import(SUPABASE_ESM_URL);
      const { createClient } = mod;
      this.client = createClient(AUTH_CONFIG.SUPABASE_URL.trim(), AUTH_CONFIG.SUPABASE_ANON_KEY.trim(), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });

      const { data } = await this.client.auth.getSession();
      this.user = data?.session?.user || null;
      if (this.user) {
        await this._syncProfileAfterLogin(false);
      }

      this.client.auth.onAuthStateChange(async (event, session) => {
        const nextUser = session?.user || null;
        const changedToSignedIn = event === 'SIGNED_IN' && nextUser;
        this.user = nextUser;
        if (!this.user) {
          this.profile = null;
          this._loggedThisSession = false;
          this._emit();
          return;
        }
        await this._syncProfileAfterLogin(changedToSignedIn);
      });
    } catch (err) {
      this.onError(err?.message || 'Could not initialize authentication service.');
    } finally {
      this.loading = false;
      this._emit();
    }
  }

  _emit() {
    this.onChange({
      configured: this.configured,
      loading: this.loading,
      user: this.user,
      profile: this.profile,
      isAdmin: this.isAdmin(),
    });
  }

  isAdmin() {
    return Boolean(this.profile?.is_admin);
  }

  _deriveProvider(user) {
    return (
      user?.app_metadata?.provider ||
      (user?.phone && !user?.email ? 'phone' : 'email')
    );
  }

  async _syncProfileAfterLogin(forceLog = false) {
    if (!this.client || !this.user) return;
    try {
      const provider = this._deriveProvider(this.user);
      if ((forceLog || !this._loggedThisSession)) {
        this._loggedThisSession = true;
        await this.client.rpc('record_login', { p_provider: provider });
      }
      const { data } = await this.client
        .from('profiles')
        .select('*')
        .eq('id', this.user.id)
        .single();
      this.profile = data || {
        id: this.user.id,
        email: this.user.email || null,
        phone: this.user.phone || null,
        full_name: this.user.user_metadata?.full_name || this.user.user_metadata?.name || 'Student',
        avatar_url: this.user.user_metadata?.avatar_url || this.user.user_metadata?.picture || null,
        provider,
        email_opt_in: true,
        is_admin: false,
      };
    } catch {
      // Non-fatal fallback
    } finally {
      this._emit();
    }
  }

  _ensureConfigured() {
    if (!this.configured || !this.client) {
      throw new Error('Supabase Auth is not connected yet. Add your public SUPABASE_URL and SUPABASE_ANON_KEY in js/core/authConfig.js (see AUTH_SETUP.md).');
    }
  }

  async signInWithOAuth(provider) {
    this._ensureConfigured();
    // Map UI button IDs to Supabase Auth provider slugs
    const providerMap = {
      google: 'google',
      github: 'github',
      linkedin: 'linkedin_oidc',
      x: 'x',
    };
    const supabaseProvider = providerMap[provider] || provider;
    const { error } = await this.client.auth.signInWithOAuth({
      provider: supabaseProvider,
      options: {
        redirectTo: getRedirectUrl(),
      },
    });
    if (error) throw error;
  }

  async sendPhoneOtp(e164Phone) {
    this._ensureConfigured();
    const cleaned = String(e164Phone || '').replace(/[\s\-()]/g, '');
    if (!/^\+[1-9]\d{6,14}$/.test(cleaned)) {
      throw new Error('Enter a valid phone number including country code (e.g., +919876543210).');
    }
    const { error } = await this.client.auth.signInWithOtp({ phone: cleaned });
    if (error) throw error;
    return cleaned;
  }

  async verifyPhoneOtp(e164Phone, token) {
    this._ensureConfigured();
    const code = String(token || '').replace(/\D/g, '').trim();
    if (code.length < 4 || code.length > 8) {
      throw new Error('Enter the numeric verification code sent to your phone.');
    }
    const { data, error } = await this.client.auth.verifyOtp({
      phone: e164Phone,
      token: code,
      type: 'sms',
    });
    if (error) throw error;
    this.user = data?.user || null;
    await this._syncProfileAfterLogin(true);
    return data;
  }

  async signInWithEmail(email, password) {
    this._ensureConfigured();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail.includes('@')) throw new Error('Enter a valid email address.');
    if (!password || String(password).length < 6) throw new Error('Password must be at least 6 characters.');
    const { data, error } = await this.client.auth.signInWithPassword({ email: cleanEmail, password });
    if (error) throw error;
    this.user = data?.user || null;
    await this._syncProfileAfterLogin(true);
    return data;
  }

  async signUpWithEmail(email, password, fullName = '') {
    this._ensureConfigured();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail.includes('@')) throw new Error('Enter a valid email address.');
    if (!password || String(password).length < 8) throw new Error('Choose a password of at least 8 characters.');
    const { data, error } = await this.client.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: getRedirectUrl(),
        data: { full_name: String(fullName || '').trim().slice(0, 80) },
      },
    });
    if (error) throw error;
    return data;
  }

  async setEmailOptIn(optIn) {
    this._ensureConfigured();
    if (!this.user) return;
    const val = Boolean(optIn);
    const { error } = await this.client
      .from('profiles')
      .update({ email_opt_in: val })
      .eq('id', this.user.id);
    if (error) throw error;
    if (this.profile) this.profile.email_opt_in = val;
    this._emit();
  }

  async signOut() {
    if (!this.client) return;
    await this.client.auth.signOut();
    this.user = null;
    this.profile = null;
    this._loggedThisSession = false;
    this._emit();
  }

  // ---- Admin-Only Operations (strictly enforced by Postgres RLS & Edge Function JWT) ----

  async fetchAdminData() {
    this._ensureConfigured();
    if (!this.isAdmin()) throw new Error('Admin access required.');

    const [profilesRes, eventsRes, campaignsRes] = await Promise.all([
      this.client.from('profiles').select('*').order('last_sign_in_at', { ascending: false }).limit(500),
      this.client.from('login_events').select('*').order('logged_in_at', { ascending: false }).limit(200),
      this.client.from('notification_campaigns').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    if (profilesRes.error) throw profilesRes.error;
    return {
      profiles: profilesRes.data || [],
      events: eventsRes.data || [],
      campaigns: campaignsRes.data || [],
    };
  }

  async sendNotification({ subject, body, audience = 'opted_in' }) {
    this._ensureConfigured();
    if (!this.isAdmin()) throw new Error('Admin access required.');
    const { data, error } = await this.client.functions.invoke('send-notification', {
      body: { subject, body, audience },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  }
}
