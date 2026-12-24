-- Migration: Link public.customers to Supabase Auth user IDs for Google Sign-In.
-- Safe to run multiple times (idempotent) in Supabase Dashboard -> SQL Editor.
-- Preserves all existing customer and order records.

create table if not exists public.customers (
  id text primary key,
  auth_user_id text unique,
  name text not null default '',
  email text not null default '',
  phone text,
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Add auth_user_id column to existing deployments
alter table public.customers add column if not exists auth_user_id text;

-- Allow phone to be null/empty initially when a customer first signs in with Google
-- (they will be prompted to enter name + contact phone right after sign-in).
alter table public.customers alter column phone drop not null;
alter table public.customers alter column email set default '';
alter table public.customers alter column name set default '';
alter table public.customers alter column password_hash drop not null;

-- Replace strict global unique constraint on phone with a partial unique index
-- so multiple incomplete Google-authenticated profiles with null/empty phone never conflict.
alter table public.customers drop constraint if exists customers_phone_key;
drop index if exists idx_customers_phone_unique;
create unique index if not exists idx_customers_phone_nonempty_unique
  on public.customers (phone)
  where phone is not null and btrim(phone) <> '';

-- Unique index linking each customer profile to one Supabase Auth user ID
create unique index if not exists idx_customers_auth_user_id_unique
  on public.customers (auth_user_id)
  where auth_user_id is not null and btrim(auth_user_id) <> '';

create index if not exists idx_customers_email on public.customers (lower(email));

-- Ensure orders keep referencing customers safely
alter table public.orders add column if not exists customer_id text references public.customers(id) on delete set null;
alter table public.orders add column if not exists customer_phone text default '';

-- Strict Row-Level Security: block all direct anon/public reads and writes.
-- Server-side Next.js API routes use SUPABASE_SERVICE_ROLE_KEY.
alter table public.customers enable row level security;

drop policy if exists "No direct anon access to customers" on public.customers;
create policy "No direct anon access to customers"
  on public.customers for all
  using (false)
  with check (false);

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
