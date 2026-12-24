-- Migration: Private server-side staff role registry for phone-number-based role assignment after OTP verification.
-- Only authorized server-side routes using SUPABASE_SERVICE_ROLE_KEY (or Supabase SQL Editor) can read/modify this table.
-- Safe to run multiple times (idempotent).

create table if not exists public.staff_accounts (
  id text primary key,
  phone text not null unique,
  role text not null check (role in ('owner', 'admin')),
  full_name text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_staff_accounts_phone_unique on public.staff_accounts (phone);
create index if not exists idx_staff_accounts_role_active on public.staff_accounts (role, is_active);

-- Strict Row-Level Security: block ALL direct anon/public reads and writes.
alter table public.staff_accounts enable row level security;

drop policy if exists "No direct anon access to staff accounts" on public.staff_accounts;
create policy "No direct anon access to staff accounts"
  on public.staff_accounts for all
  using (false)
  with check (false);

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';

-- Example (run separately with your real 10-digit numbers — do NOT commit real numbers to git):
-- insert into public.staff_accounts (id, phone, role, full_name, is_active)
-- values
--   ('staff-admin-1', '9876543210', 'admin', 'Dood Admin', true),
--   ('staff-owner-1', '9123456789', 'owner', 'Canteen Owner', true)
-- on conflict (phone) do update
--   set role = excluded.role,
--       full_name = excluded.full_name,
--       is_active = excluded.is_active,
--       updated_at = now();
