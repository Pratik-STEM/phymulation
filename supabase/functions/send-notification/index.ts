// Supabase Edge Function: send-notification
// Deploy with:
//   supabase secrets set RESEND_API_KEY=re_xxx FROM_EMAIL="Phymulation <updates@yourdomain.com>" ALLOWED_ORIGIN="https://your-site.vercel.app"
//   supabase functions deploy send-notification
//
// Strictly verifies the caller's JWT and confirms public.profiles.is_admin = true in Postgres
// before fetching opted-in emails and sending batched notifications via Resend.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*';

const corsHeaders = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('FROM_EMAIL') || 'Phymulation <onboarding@resend.dev>';
    const siteUrl = Deno.env.get('ALLOWED_ORIGIN') || 'https://phymulation.vercel.app';

    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return json({ error: 'Missing Authorization header' }, 401);
    }

    // 1. Verify caller identity using their JWT
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return json({ error: 'Invalid or expired session' }, 401);
    }

    // 2. Confirm admin privilege in Postgres via service role
    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('is_admin')
      .eq('id', userData.user.id)
      .single();

    if (!callerProfile?.is_admin) {
      return json({ error: 'Admin access required' }, 403);
    }

    // 3. Validate payload
    const payload = await req.json();
    const subject = String(payload?.subject || '').trim().slice(0, 140);
    const message = String(payload?.body || '').trim().slice(0, 8000);
    const audience = payload?.audience === 'all_with_email' ? 'all_with_email' : 'opted_in';

    if (!subject || !message) {
      return json({ error: 'Subject and message are required.' }, 400);
    }
    if (!resendKey) {
      return json({ error: 'RESEND_API_KEY is not configured in Supabase secrets yet.' }, 500);
    }

    // 4. Query target emails
    let q = adminClient.from('profiles').select('email, full_name').not('email', 'is', null);
    if (audience === 'opted_in') q = q.eq('email_opt_in', true);
    const { data: rows, error: qErr } = await q;
    if (qErr) return json({ error: qErr.message }, 500);

    const uniqueEmails = Array.from(
      new Set((rows || []).map((r) => String(r.email || '').trim().toLowerCase()).filter(Boolean)),
    );
    if (uniqueEmails.length === 0) {
      return json({ error: 'No matching email recipients found.' }, 400);
    }

    const htmlBody = `
      <div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;background:#0a0e18;color:#e8eaf0;padding:28px;border-radius:12px;border:1px solid #1e293b;">
        <div style="font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:#38bdf8;margin-bottom:8px;">Phymulation Update</div>
        <h1 style="font-size:20px;margin:0 0 16px;color:#ffffff;">${escapeHtml(subject)}</h1>
        <div style="font-size:14px;line-height:1.65;color:#cbd5e1;white-space:pre-line;">${escapeHtml(message)}</div>
        <div style="margin-top:24px;padding-top:16px;border-top:1px solid #1e293b;font-size:12px;color:#94a3b8;">
          <a href="${escapeHtml(siteUrl)}" style="color:#38bdf8;text-decoration:none;">Explore Phymulation →</a><br/>
          You can turn off update emails anytime from your account menu on Phymulation.
        </div>
      </div>
    `;

    // 5. Send via Resend BCC batches (max 45 per request to keep recipients private!)
    let sent = 0;
    let lastError = '';
    for (let i = 0; i < uniqueEmails.length; i += 45) {
      const batch = uniqueEmails.slice(i, i + 45);
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [fromEmail],
          bcc: batch,
          subject,
          text: `${message}\n\nExplore Phymulation: ${siteUrl}`,
          html: htmlBody,
        }),
      });
      if (!res.ok) {
        lastError = await res.text();
      } else {
        sent += batch.length;
      }
    }

    // 6. Log campaign audit row
    await adminClient.from('notification_campaigns').insert({
      sent_by: userData.user.id,
      subject,
      body_text: message,
      audience,
      recipient_count: sent,
      status: lastError ? (sent > 0 ? 'partial' : 'failed') : 'sent',
      error_message: lastError ? lastError.slice(0, 500) : null,
    });

    if (sent === 0 && lastError) {
      return json({ error: `Email delivery failed: ${lastError}` }, 502);
    }

    return json({ ok: true, sent, total: uniqueEmails.length, warning: lastError || null });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected server error' }, 500);
  }
});
