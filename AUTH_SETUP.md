# Phymulation — Auth & Admin Notification Backend Setup (100% Free Tier)

All 90 simulations work **without signing in**. This optional backend lets users sign in via **Google, GitHub, LinkedIn, X, Phone Number (SMS OTP), or Email**, lets **you** see everyone who logs in, and lets **you** send email notifications right from the built-in **Admin Dashboard**.

---

## Status: Project Connected!
Your Supabase project **`gppflpfrtyxzvctqbffd`** (`https://gppflpfrtyxzvctqbffd.supabase.co`) is already connected in `js/core/authConfig.js`, and Steps 1–3 (`profiles`, `login_events`, `notification_campaigns`, RLS, and triggers) are **already applied live**!

## Remaining Steps to Finish Going Live

### Step 1: Set Your Site URL & Redirect URLs
In Supabase → **Authentication → URL Configuration**:
- **Site URL**: `https://your-site.vercel.app`
- **Redirect URLs**:
  - `https://your-site.vercel.app`
  - `https://your-site.vercel.app/**`
  - `http://localhost:8080/**`

### Step 2: Enable Sign-In Providers (Authentication → Sign In / Providers)
Your Supabase Callback URL (used in every OAuth app below) is:
```
https://gppflpfrtyxzvctqbffd.supabase.co/auth/v1/callback
```

- **Google**: [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth 2.0 Web Client → add callback URL above → paste Client ID & Secret in Supabase → **Google**.
- **GitHub**: GitHub **Settings → Developer settings → OAuth Apps → New OAuth App** → add callback URL above → paste Client ID & Secret in Supabase → **GitHub**.
- **LinkedIn**: [LinkedIn Developers](https://www.linkedin.com/developers/) → enable **Sign In with LinkedIn using OpenID Connect** → add callback URL → paste into Supabase → **LinkedIn (OIDC)**.
- **X (Twitter)**: [developer.x.com](https://developer.x.com/) → enable **OAuth 2.0** (Web App, request `users.read` + `tweet.read` + `users.email`) → add callback URL → paste Client ID & Secret into Supabase → **X / Twitter**.
- **Phone Number (SMS OTP)**: Supabase → **Authentication → Providers → Phone**, enable Phone and connect **Twilio** (or MessageBird / Vonage / Textlocal).
- **Email**: Already enabled by default!

### Step 3: Make Yourself Admin
1. Open your live site, click **Sign In**, and sign in once with `pratik.stem.21@gmail.com`.
2. In Supabase **SQL Editor**, run:
   ```sql
   update public.profiles
      set is_admin = true
    where lower(email) = lower('pratik.stem.21@gmail.com');
   ```
3. Reload your website → click your avatar → **Admin Dashboard** appears!

### Step 4: Deploy Email Notification Sender (Optional, Free with Resend)
1. Sign up free at [resend.com](https://resend.com) and create an API key.
2. Run:
   ```bash
   npx supabase login
   npx supabase link --project-ref gppflpfrtyxzvctqbffd
   npx supabase secrets set RESEND_API_KEY="re_your_key" FROM_EMAIL="Phymulation <updates@yourdomain.com>" ALLOWED_ORIGIN="https://your-site.vercel.app"
   npx supabase functions deploy send-notification --no-verify-jwt
   ```
   *(`--no-verify-jwt` is required because this app uses Supabase's modern `sb_publishable_...` key; the function strictly verifies your user JWT and `is_admin = true` inside Postgres before sending any email.)*
