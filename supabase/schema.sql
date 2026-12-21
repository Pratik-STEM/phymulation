-- =============================================================================
-- Phymulation — Hardened Supabase Auth, User Directory, Login Audit & Email Log
-- Follows Supabase Postgres Best Practices:
--   - Non-exposed `private` schema for SECURITY DEFINER admin helper
--   - Explicit LEAST-PRIVILEGE GRANTs (no anon access to user tables)
--   - `TO authenticated` + `(select auth.uid())` (no deprecated auth.role())
--   - RLS enabled on every public table + anti-escalation trigger
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- 1. User profiles table (automatically synced with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  phone text,
  full_name text,
  avatar_url text,
  provider text not null default 'email',
  is_admin boolean not null default false,
  email_opt_in boolean not null default true,
  sign_in_count integer not null default 1,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Append-only login history so you can see who logged in and when
create table if not exists public.login_events (
  id bigserial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  email text,
  phone text,
  provider text not null default 'email',
  logged_in_at timestamptz not null default now()
);

create index if not exists login_events_logged_in_at_idx
  on public.login_events (logged_in_at desc);

create index if not exists login_events_user_id_idx
  on public.login_events (user_id);

create index if not exists profiles_last_sign_in_idx
  on public.profiles (last_sign_in_at desc);

-- 3. Campaign log of notification emails sent from the Admin Dashboard
create table if not exists public.notification_campaigns (
  id bigserial primary key,
  sent_by uuid references public.profiles (id) on delete set null,
  subject text not null,
  body_text text not null,
  audience text not null default 'opted_in',
  recipient_count integer not null default 0,
  status text not null default 'sent',
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists notification_campaigns_sent_by_idx
  on public.notification_campaigns (sent_by);

-- 4. Private security helper: check if the current caller is an admin (never exposed to REST API)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then false
    else coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
  end;
$$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- 5. Prevent non-admin users from escalating their own is_admin flag or rewriting created_at
create or replace function private.protect_profile_admin_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user = 'authenticated' and not private.is_admin() then
    new.is_admin := old.is_admin;
    new.sign_in_count := old.sign_in_count;
    new.created_at := old.created_at;
    new.last_sign_in_at := old.last_sign_in_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_admin_flag on public.profiles;
create trigger trg_protect_profile_admin_flag
  before update on public.profiles
  for each row execute function private.protect_profile_admin_flag();

-- 6. Auto-create/update profile when a user signs up via Google, GitHub, LinkedIn, X, Phone, or Email
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider text;
  v_name text;
  v_avatar text;
begin
  v_provider := coalesce(
    new.raw_app_meta_data ->> 'provider',
    case when new.phone is not null and new.email is null then 'phone' else 'email' end
  );
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'user_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'preferred_username'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Student'
  );
  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );

  insert into public.profiles (id, email, phone, full_name, avatar_url, provider, created_at, last_sign_in_at, updated_at)
  values (new.id, new.email, new.phone, v_name, v_avatar, v_provider, now(), now(), now())
  on conflict (id) do update set
    email = coalesce(excluded.email, public.profiles.email),
    phone = coalesce(excluded.phone, public.profiles.phone),
    full_name = coalesce(nullif(excluded.full_name, 'Student'), public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    provider = excluded.provider,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- 7. RPC called by frontend once per sign-in session to log login activity safely
create or replace function public.record_login(p_provider text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_phone text;
  v_provider text;
  v_last timestamptz;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select email, phone, provider, last_sign_in_at
    into v_email, v_phone, v_provider, v_last
  from public.profiles
  where id = v_uid;

  v_provider := left(coalesce(nullif(trim(p_provider), ''), v_provider, 'email'), 32);

  if v_last is null or (now() - v_last) > interval '60 seconds' then
    update public.profiles
       set last_sign_in_at = now(),
           sign_in_count = sign_in_count + 1,
           provider = v_provider,
           updated_at = now()
     where id = v_uid;

    insert into public.login_events (user_id, email, phone, provider)
    values (v_uid, v_email, v_phone, v_provider);
  end if;
end;
$$;

revoke all on function public.record_login(text) from public, anon;
grant execute on function public.record_login(text) to authenticated;

-- 8. Explicit table grants for Data API (no anon access to any user data!)
revoke all on public.profiles, public.login_events, public.notification_campaigns from anon, public;
grant select, update (full_name, avatar_url, email_opt_in) on public.profiles to authenticated;
grant select on public.login_events to authenticated;
grant select, insert on public.notification_campaigns to authenticated;
grant usage, select on sequence public.login_events_id_seq to authenticated;
grant usage, select on sequence public.notification_campaigns_id_seq to authenticated;

-- 9. Row Level Security (RLS) — strict least privilege
alter table public.profiles enable row level security;
alter table public.login_events enable row level security;
alter table public.notification_campaigns enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()))
  with check ((select auth.uid()) = id or (select private.is_admin()));

drop policy if exists "login_events_select_admin" on public.login_events;
create policy "login_events_select_admin"
  on public.login_events for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "campaigns_select_admin" on public.notification_campaigns;
create policy "campaigns_select_admin"
  on public.notification_campaigns for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "campaigns_insert_admin" on public.notification_campaigns;
create policy "campaigns_insert_admin"
  on public.notification_campaigns for insert
  to authenticated
  with check ((select private.is_admin()));
