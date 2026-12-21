import { PhymulationAuth, escapeAuthHtml, getSafeAvatarUrl, buildUsersCsv } from './auth.js?v=1';

const PROVIDER_LABELS = {
  google: 'Google',
  github: 'GitHub',
  linkedin_oidc: 'LinkedIn',
  linkedin: 'LinkedIn',
  x: 'X',
  twitter: 'X',
  phone: 'Phone',
  email: 'Email',
};

function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getInitials(profile, user) {
  const src = profile?.full_name || user?.email || user?.phone || 'P';
  const parts = String(src).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(src).replace(/^\+/, '').slice(0, 2).toUpperCase();
}

export function initAuthUI({ onToast } = {}) {
  const toast = (msg, isErr = false) => {
    if (typeof onToast === 'function') onToast(msg, isErr);
  };

  const triggerBtn = document.getElementById('btn-auth-open');
  const triggerLabel = document.getElementById('auth-btn-label');
  const triggerAvatar = document.getElementById('auth-btn-avatar');
  const triggerIcon = document.getElementById('auth-btn-icon');
  const accountMenu = document.getElementById('auth-account-menu');

  const authModal = document.getElementById('auth-modal');
  const authModalClose = document.getElementById('btn-close-auth-modal');
  const authStatusBox = document.getElementById('auth-modal-status');
  const authTabSocial = document.getElementById('btn-auth-tab-social');
  const authTabPhone = document.getElementById('btn-auth-tab-phone');
  const authTabEmail = document.getElementById('btn-auth-tab-email');
  const authPaneSocial = document.getElementById('auth-pane-social');
  const authPanePhone = document.getElementById('auth-pane-phone');
  const authPaneEmail = document.getElementById('auth-pane-email');

  const phoneFormSend = document.getElementById('auth-phone-send-form');
  const phoneCountry = document.getElementById('auth-phone-country');
  const phoneInput = document.getElementById('auth-phone-input');
  const phoneFormVerify = document.getElementById('auth-phone-verify-form');
  const phoneOtpInput = document.getElementById('auth-phone-otp');
  const phoneChangeBtn = document.getElementById('btn-auth-phone-change');
  let pendingE164 = '';

  const emailForm = document.getElementById('auth-email-form');
  const emailModeToggle = document.getElementById('btn-auth-email-mode');
  const emailNameWrap = document.getElementById('auth-email-name-wrap');
  const emailNameInput = document.getElementById('auth-email-name');
  const emailInput = document.getElementById('auth-email-input');
  const emailPassInput = document.getElementById('auth-email-password');
  const emailSubmitBtn = document.getElementById('btn-auth-email-submit');
  let emailIsSignUp = false;

  // Admin modal refs
  const adminModal = document.getElementById('admin-dashboard-modal');
  const adminCloseBtn = document.getElementById('btn-close-admin-modal');
  const adminRefreshBtn = document.getElementById('btn-admin-refresh');
  const adminStatsRow = document.getElementById('admin-stats-row');
  const adminSearch = document.getElementById('admin-user-search');
  const adminExportCsv = document.getElementById('btn-admin-export-csv');
  const adminCopyEmails = document.getElementById('btn-admin-copy-emails');
  const adminUsersBody = document.getElementById('admin-users-body');
  const adminEventsBody = document.getElementById('admin-events-body');
  const adminCampaignsBody = document.getElementById('admin-campaigns-body');
  const adminNotifyForm = document.getElementById('admin-notify-form');
  const adminNotifyStatus = document.getElementById('admin-notify-status');
  const adminNotifySubject = document.getElementById('admin-notify-subject');
  const adminNotifyBody = document.getElementById('admin-notify-body');
  const adminNotifyAudience = document.getElementById('admin-notify-audience');
  const adminMailtoFallback = document.getElementById('btn-admin-mailto-fallback');

  let cachedAdminData = { profiles: [], events: [], campaigns: [] };
  let activeAuthState = { configured: false, user: null, profile: null, isAdmin: false };

  function setStatus(msg, tone = 'info') {
    if (!authStatusBox) return;
    if (!msg) {
      authStatusBox.classList.add('hidden');
      authStatusBox.textContent = '';
      return;
    }
    const styles = {
      info: 'bg-sky-500/10 border-sky-400/25 text-sky-200',
      ok: 'bg-emerald-500/10 border-emerald-400/25 text-emerald-200',
      err: 'bg-rose-500/10 border-rose-400/25 text-rose-200',
      warn: 'bg-amber-500/10 border-amber-400/25 text-amber-200',
    };
    authStatusBox.className = `rounded-lg border px-3 py-2 text-xs leading-relaxed ${styles[tone] || styles.info}`;
    authStatusBox.textContent = msg;
  }

  function showAuthTab(tab) {
    const map = [
      ['social', authTabSocial, authPaneSocial],
      ['phone', authTabPhone, authPanePhone],
      ['email', authTabEmail, authPaneEmail],
    ];
    for (const [id, btn, pane] of map) {
      const active = id === tab;
      if (btn) {
        btn.className = active
          ? 'flex-1 py-1.5 px-2 rounded-md text-xs font-medium bg-white/[0.11] text-white border border-white/15 transition-colors'
          : 'flex-1 py-1.5 px-2 rounded-md text-xs font-medium text-zinc-400 hover:text-zinc-200 border border-transparent transition-colors';
      }
      if (pane) pane.classList.toggle('hidden', !active);
    }
  }

  function openAuthModal() {
    if (!authModal) return;
    accountMenu?.classList.add('hidden');
    authModal.classList.remove('hidden');
    if (!activeAuthState.configured) {
      setStatus(
        'Backend not connected yet. Add your public SUPABASE_URL and SUPABASE_ANON_KEY to js/core/authConfig.js (steps in AUTH_SETUP.md) to activate live Google, GitHub, LinkedIn, X, Phone, and Email sign-in.',
        'warn',
      );
    } else {
      setStatus('');
    }
  }

  function closeAuthModal() {
    authModal?.classList.add('hidden');
  }

  function renderAccountMenu(state) {
    if (!accountMenu || !state.user) return;
    const p = state.profile || {};
    const name = p.full_name || state.user.email || state.user.phone || 'Student';
    const sub = p.email || p.phone || '';
    const prov = PROVIDER_LABELS[p.provider] || p.provider || 'Email';
    const optIn = p.email_opt_in !== false;

    accountMenu.innerHTML = `
      <div class="px-3 py-2.5 border-b border-white/[0.08] space-y-0.5">
        <div class="flex items-center justify-between gap-2">
          <div class="text-xs font-semibold text-white truncate">${escapeAuthHtml(name)}</div>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.07] text-sky-300 border border-white/[0.08] shrink-0">${escapeAuthHtml(prov)}</span>
        </div>
        ${sub ? `<div class="text-[11px] font-mono text-zinc-400 truncate">${escapeAuthHtml(sub)}</div>` : ''}
      </div>
      ${p.email ? `
        <label class="flex items-center justify-between gap-2 px-3 py-2 text-[11px] text-zinc-300 hover:bg-white/[0.04] cursor-pointer border-b border-white/[0.06]">
          <span>Email me simulation updates</span>
          <input id="auth-optin-toggle" type="checkbox" ${optIn ? 'checked' : ''} class="accent-[#4f7ef7] w-3.5 h-3.5 cursor-pointer" />
        </label>
      ` : ''}
      <div class="p-1.5 space-y-1">
        ${state.isAdmin ? `
          <button id="btn-open-admin-dashboard" type="button"
            class="w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium text-emerald-300 hover:bg-emerald-500/15 transition-colors flex items-center justify-between">
            <span>Admin Dashboard</span>
            <span class="text-[10px] font-mono opacity-80">Owner</span>
          </button>
        ` : ''}
        <button id="btn-auth-signout" type="button"
          class="w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors">
          Sign Out
        </button>
      </div>
    `;

    accountMenu.querySelector('#auth-optin-toggle')?.addEventListener('change', async (e) => {
      try {
        await auth.setEmailOptIn(e.target.checked);
        toast(e.target.checked ? 'Subscribed to simulation updates.' : 'Unsubscribed from update emails.', false);
      } catch (err) {
        toast(err?.message || 'Could not update preference.', true);
      }
    });
    accountMenu.querySelector('#btn-open-admin-dashboard')?.addEventListener('click', () => {
      accountMenu.classList.add('hidden');
      openAdminDashboard();
    });
    accountMenu.querySelector('#btn-auth-signout')?.addEventListener('click', async () => {
      accountMenu.classList.add('hidden');
      await auth.signOut();
      toast('Signed out.', false);
    });
  }

  function updateHeaderButton(state) {
    activeAuthState = state;
    if (!triggerBtn) return;

    if (state.user) {
      const avatar = getSafeAvatarUrl(state.profile?.avatar_url || state.user?.user_metadata?.avatar_url || state.user?.user_metadata?.picture);
      const first = (state.profile?.full_name || state.user.email || state.user.phone || 'Account').split(/[\s@]/)[0];
      if (triggerLabel) triggerLabel.textContent = first.slice(0, 10);
      if (triggerIcon) triggerIcon.classList.add('hidden');
      if (triggerAvatar) {
        triggerAvatar.classList.remove('hidden');
        if (avatar) {
          triggerAvatar.innerHTML = `<img src="${escapeAuthHtml(avatar)}" alt="" class="w-full h-full object-cover rounded-full" referrerpolicy="no-referrer" />`;
        } else {
          triggerAvatar.textContent = getInitials(state.profile, state.user);
        }
      }
      renderAccountMenu(state);
    } else {
      if (triggerLabel) triggerLabel.textContent = 'Sign In';
      if (triggerIcon) triggerIcon.classList.remove('hidden');
      if (triggerAvatar) {
        triggerAvatar.classList.add('hidden');
        triggerAvatar.innerHTML = '';
      }
      accountMenu?.classList.add('hidden');
    }
  }

  const auth = new PhymulationAuth({
    onChange: (state) => updateHeaderButton(state),
    onError: (msg) => toast(msg, true),
  });

  // Wire header trigger
  triggerBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (activeAuthState.user) {
      accountMenu?.classList.toggle('hidden');
    } else {
      openAuthModal();
    }
  });

  document.addEventListener('click', (e) => {
    if (accountMenu && !accountMenu.classList.contains('hidden')) {
      if (!accountMenu.contains(e.target) && !triggerBtn?.contains(e.target)) {
        accountMenu.classList.add('hidden');
      }
    }
  });

  // Close buttons & backdrop clicks
  authModalClose?.addEventListener('click', closeAuthModal);
  authModal?.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuthModal();
  });

  adminCloseBtn?.addEventListener('click', () => adminModal?.classList.add('hidden'));
  adminModal?.addEventListener('click', (e) => {
    if (e.target === adminModal) adminModal.classList.add('hidden');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
      adminModal?.classList.add('hidden');
      accountMenu?.classList.add('hidden');
    }
  });

  // Tabs inside Auth Modal
  authTabSocial?.addEventListener('click', () => { showAuthTab('social'); setStatus(activeAuthState.configured ? '' : authStatusBox?.textContent || '', 'warn'); });
  authTabPhone?.addEventListener('click', () => showAuthTab('phone'));
  authTabEmail?.addEventListener('click', () => showAuthTab('email'));

  // OAuth Provider Buttons (Google, GitHub, LinkedIn, X)
  authModal?.querySelectorAll('[data-oauth-provider]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const provider = btn.dataset.oauthProvider;
      const orig = btn.disabled;
      btn.disabled = true;
      setStatus(`Connecting to ${PROVIDER_LABELS[provider] || provider}…`, 'info');
      try {
        await auth.signInWithOAuth(provider);
      } catch (err) {
        setStatus(err?.message || `Could not sign in with ${provider}.`, 'err');
      } finally {
        btn.disabled = orig;
      }
    });
  });

  // Phone OTP Send & Verify
  phoneFormSend?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cc = phoneCountry?.value || '+91';
    const rawNum = String(phoneInput?.value || '').trim();
    const full = rawNum.startsWith('+') ? rawNum : `${cc}${rawNum}`;
    try {
      setStatus('Sending SMS verification code…', 'info');
      pendingE164 = await auth.sendPhoneOtp(full);
      phoneFormSend.classList.add('hidden');
      phoneFormVerify?.classList.remove('hidden');
      phoneOtpInput?.focus();
      setStatus(`Verification code sent to ${pendingE164}. Enter it below.`, 'ok');
    } catch (err) {
      setStatus(err?.message || 'Could not send SMS OTP.', 'err');
    }
  });

  phoneFormVerify?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      setStatus('Verifying code…', 'info');
      await auth.verifyPhoneOtp(pendingE164, phoneOtpInput?.value || '');
      closeAuthModal();
      toast('Signed in with phone number!', false);
    } catch (err) {
      setStatus(err?.message || 'Invalid or expired code.', 'err');
    }
  });

  phoneChangeBtn?.addEventListener('click', () => {
    phoneFormVerify?.classList.add('hidden');
    phoneFormSend?.classList.remove('hidden');
    setStatus('');
  });

  // Email Sign In / Sign Up
  emailModeToggle?.addEventListener('click', () => {
    emailIsSignUp = !emailIsSignUp;
    emailNameWrap?.classList.toggle('hidden', !emailIsSignUp);
    if (emailSubmitBtn) emailSubmitBtn.textContent = emailIsSignUp ? 'Create Account' : 'Sign In with Email';
    emailModeToggle.textContent = emailIsSignUp ? 'Already have an account? Sign in' : 'New here? Create an account';
    setStatus('');
  });

  emailForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      setStatus(emailIsSignUp ? 'Creating your account…' : 'Signing in…', 'info');
      if (emailIsSignUp) {
        await auth.signUpWithEmail(emailInput?.value, emailPassInput?.value, emailNameInput?.value);
        setStatus('Account created! Check your inbox for a confirmation link.', 'ok');
      } else {
        await auth.signInWithEmail(emailInput?.value, emailPassInput?.value);
        closeAuthModal();
        toast('Welcome back to Phymulation!', false);
      }
    } catch (err) {
      setStatus(err?.message || 'Authentication failed.', 'err');
    }
  });

  // ---- Admin Dashboard ----
  function renderAdminUsers() {
    if (!adminUsersBody) return;
    const q = String(adminSearch?.value || '').trim().toLowerCase();
    const list = (cachedAdminData.profiles || []).filter((p) => {
      if (!q) return true;
      return `${p.full_name || ''} ${p.email || ''} ${p.phone || ''} ${p.provider || ''}`.toLowerCase().includes(q);
    });
    if (list.length === 0) {
      adminUsersBody.innerHTML = '<tr><td colspan="6" class="py-6 text-center text-xs text-zinc-500">No users match.</td></tr>';
      return;
    }
    adminUsersBody.innerHTML = list.map((p) => `
      <tr class="border-t border-white/[0.06] hover:bg-white/[0.03]">
        <td class="py-2 pr-3 text-xs text-zinc-100 font-medium">${escapeAuthHtml(p.full_name || 'Student')}</td>
        <td class="py-2 pr-3 text-xs font-mono text-zinc-300">${escapeAuthHtml(p.email || p.phone || '—')}</td>
        <td class="py-2 pr-3"><span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] text-sky-300">${escapeAuthHtml(PROVIDER_LABELS[p.provider] || p.provider)}</span></td>
        <td class="py-2 pr-3 text-xs font-mono text-zinc-300 tabular-nums">${escapeAuthHtml(p.sign_in_count ?? 1)}</td>
        <td class="py-2 pr-3 text-[11px] font-mono ${p.email_opt_in ? 'text-emerald-400' : 'text-zinc-500'}">${p.email ? (p.email_opt_in ? 'Opt-In' : 'Off') : 'No email'}</td>
        <td class="py-2 text-[11px] font-mono text-zinc-400 whitespace-nowrap">${escapeAuthHtml(fmtTime(p.last_sign_in_at))}</td>
      </tr>
    `).join('');
  }

  function renderAdminDashboard() {
    const { profiles, events, campaigns } = cachedAdminData;
    const optedInEmails = profiles.filter((p) => p.email && p.email_opt_in);
    const totalLogins = profiles.reduce((s, p) => s + (Number(p.sign_in_count) || 1), 0);

    if (adminStatsRow) {
      adminStatsRow.innerHTML = [
        ['Total Users', profiles.length, 'text-white'],
        ['With Email', profiles.filter((p) => p.email).length, 'text-sky-300'],
        ['Opted-In Emails', optedInEmails.length, 'text-emerald-300'],
        ['Total Logins', totalLogins, 'text-amber-300'],
      ].map(([lbl, val, col]) => `
        <div class="rounded-lg bg-white/[0.03] border border-white/[0.08] p-3">
          <div class="text-[10px] font-mono uppercase tracking-wider text-zinc-500">${lbl}</div>
          <div class="text-xl font-bold tabular-nums mt-0.5 ${col}">${val}</div>
        </div>
      `).join('');
    }
    renderAdminUsers();

    if (adminEventsBody) {
      adminEventsBody.innerHTML = events.length
        ? events.map((ev) => `
          <tr class="border-t border-white/[0.06]">
            <td class="py-2 pr-3 text-xs font-mono text-zinc-200">${escapeAuthHtml(ev.email || ev.phone || ev.user_id?.slice(0, 8))}</td>
            <td class="py-2 pr-3"><span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] text-sky-300">${escapeAuthHtml(PROVIDER_LABELS[ev.provider] || ev.provider)}</span></td>
            <td class="py-2 text-[11px] font-mono text-zinc-400">${escapeAuthHtml(fmtTime(ev.logged_in_at))}</td>
          </tr>
        `).join('')
        : '<tr><td colspan="3" class="py-6 text-center text-xs text-zinc-500">No login events recorded yet.</td></tr>';
    }

    if (adminCampaignsBody) {
      adminCampaignsBody.innerHTML = campaigns.length
        ? campaigns.map((c) => `
          <div class="rounded-lg border border-white/[0.08] bg-white/[0.02] p-2.5 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-medium text-white truncate">${escapeAuthHtml(c.subject)}</div>
              <span class="text-[10px] font-mono ${c.status === 'sent' ? 'text-emerald-400' : 'text-amber-400'}">${escapeAuthHtml(c.status)} · ${escapeAuthHtml(c.recipient_count)} sent</span>
            </div>
            <div class="text-[11px] font-mono text-zinc-500">${escapeAuthHtml(fmtTime(c.created_at))} · Audience: ${escapeAuthHtml(c.audience)}</div>
          </div>
        `).join('')
        : '<div class="text-xs text-zinc-500 py-3">No notifications sent yet.</div>';
    }
  }

  async function refreshAdminData() {
    if (adminNotifyStatus) adminNotifyStatus.textContent = '';
    try {
      cachedAdminData = await auth.fetchAdminData();
      renderAdminDashboard();
    } catch (err) {
      toast(err?.message || 'Could not load admin dashboard.', true);
    }
  }

  async function openAdminDashboard() {
    if (!adminModal || !activeAuthState.isAdmin) return;
    adminModal.classList.remove('hidden');
    await refreshAdminData();
  }

  adminModal?.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.adminTab;
      adminModal.querySelectorAll('[data-admin-tab]').forEach((b) => {
        const active = b.dataset.adminTab === target;
        b.className = active
          ? 'px-3 py-1.5 rounded-md text-xs font-medium bg-white/[0.11] text-white border border-white/15'
          : 'px-3 py-1.5 rounded-md text-xs font-medium text-zinc-400 hover:text-white border border-transparent';
      });
      adminModal.querySelectorAll('[data-admin-pane]').forEach((p) => {
        p.classList.toggle('hidden', p.dataset.adminPane !== target);
      });
    });
  });

  adminSearch?.addEventListener('input', renderAdminUsers);
  adminRefreshBtn?.addEventListener('click', refreshAdminData);

  adminExportCsv?.addEventListener('click', () => {
    const csv = buildUsersCsv(cachedAdminData.profiles);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phymulation-users-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  adminCopyEmails?.addEventListener('click', async () => {
    const emails = Array.from(new Set(cachedAdminData.profiles.filter((p) => p.email && p.email_opt_in).map((p) => p.email)));
    if (!emails.length) return toast('No opted-in emails yet.', true);
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      toast(`Copied ${emails.length} opted-in emails!`, false);
    } catch {
      toast('Clipboard permission denied.', true);
    }
  });

  adminMailtoFallback?.addEventListener('click', () => {
    const audience = adminNotifyAudience?.value === 'all_with_email' ? 'all_with_email' : 'opted_in';
    const emails = Array.from(new Set(
      cachedAdminData.profiles
        .filter((p) => p.email && (audience === 'all_with_email' || p.email_opt_in))
        .map((p) => p.email),
    ));
    if (!emails.length) return toast('No matching emails.', true);
    const subject = encodeURIComponent(String(adminNotifySubject?.value || 'Phymulation Update'));
    const body = encodeURIComponent(String(adminNotifyBody?.value || ''));
    window.location.href = `mailto:?bcc=${encodeURIComponent(emails.join(','))}&subject=${subject}&body=${body}`;
  });

  adminNotifyForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const subject = String(adminNotifySubject?.value || '').trim();
    const body = String(adminNotifyBody?.value || '').trim();
    const audience = adminNotifyAudience?.value === 'all_with_email' ? 'all_with_email' : 'opted_in';
    if (!subject || !body) return;
    if (adminNotifyStatus) {
      adminNotifyStatus.className = 'text-xs text-sky-300';
      adminNotifyStatus.textContent = 'Sending notification emails…';
    }
    try {
      const res = await auth.sendNotification({ subject, body, audience });
      if (adminNotifyStatus) {
        adminNotifyStatus.className = 'text-xs text-emerald-400';
        adminNotifyStatus.textContent = `Sent to ${res.sent} / ${res.total} users!`;
      }
      if (adminNotifySubject) adminNotifySubject.value = '';
      if (adminNotifyBody) adminNotifyBody.value = '';
      await refreshAdminData();
    } catch (err) {
      if (adminNotifyStatus) {
        adminNotifyStatus.className = 'text-xs text-amber-300';
        adminNotifyStatus.textContent = `${err?.message || 'Send failed.'} You can also use "Open in Mail (BCC)" right beside this button.`;
      }
    }
  });

  // Boot auth asynchronously (never blocks gallery or simulations!)
  auth.init();
  return auth;
}
