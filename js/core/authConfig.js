/**
 * Phymulation — Public Supabase Client Configuration
 *
 * Connected to live Supabase project: Pratik-STEM's Project (gppflpfrtyxzvctqbffd)
 * Uses Supabase's modern publishable key (safe in frontend JS — protected by Postgres RLS).
 * NEVER put secret keys (`sb_secret_...`), `service_role`, or `RESEND_API_KEY` here.
 */
export const AUTH_CONFIG = {
  SUPABASE_URL: 'https://gppflpfrtyxzvctqbffd.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_6QrtfahhZ4MTTqacgCRoQw_vlRfb-Qw',
  // UI hint only; real admin access is strictly enforced by Postgres RLS & private.is_admin()
  ADMIN_EMAILS: ['pratik.stem.21@gmail.com'],
  REDIRECT_URL: '',
};
