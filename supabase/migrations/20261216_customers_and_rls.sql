-- Migration: Add public.customers table, order customer_id link, strict RLS, and reload PostgREST schema cache.
-- Safe to run multiple times (idempotent) in Supabase Dashboard -> SQL Editor.

create table if not exists public.customers (
  id text primary key,
  name text not null,
  email text not null default '',
  phone text not null unique,
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure existing columns match api/_lib/store.js expectations
alter table public.customers alter column email set default '';
alter table public.customers alter column password_hash drop not null;

-- Ensure orders table has customer linkage & idempotency columns
alter table public.orders add column if not exists customer_id text references public.customers(id) on delete set null;
alter table public.orders add column if not exists customer_phone text default '';
alter table public.orders add column if not exists client_request_id text unique;
alter table public.orders add column if not exists cancelled_at timestamptz;

-- Ensure canteen_settings supports open / paused / closed states
alter table public.canteen_settings add column if not exists canteen_status text not null default 'open';

create unique index if not exists idx_customers_phone_unique on public.customers (phone);
create index if not exists idx_customers_email on public.customers (lower(email));
create index if not exists idx_orders_customer_id on public.orders (customer_id);
create index if not exists idx_orders_client_req on public.orders (client_request_id);

-- Strict Row-Level Security: block all direct anon/public access to customers.
-- Server-side Vercel API routes use SUPABASE_SERVICE_ROLE_KEY and bypass RLS safely.
alter table public.customers enable row level security;

drop policy if exists "No direct anon access to customers" on public.customers;
create policy "No direct anon access to customers"
  on public.customers for all
  using (false)
  with check (false);

-- Refresh PostgREST schema cache immediately so /rest/v1/customers is recognized
notify pgrst, 'reload schema';
