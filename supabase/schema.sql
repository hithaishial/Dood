-- Dood College Canteen — Supabase Postgres Schema & Migration
-- Run this in your Supabase Dashboard -> SQL Editor.

create table if not exists public.canteen_settings (
  id integer primary key check (id = 1),
  canteen_name text not null default 'Dood',
  accepting_orders boolean not null default true,
  canteen_status text not null default 'open',
  platform_fee integer not null default 2 check (platform_fee >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id text primary key,
  name text not null,
  email text not null default '',
  phone text not null unique,
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  category text not null,
  description text not null default '',
  price integer not null check (price > 0),
  packaging_charge integer not null default 5 check (packaging_charge >= 0),
  is_available boolean not null default true,
  image_url text not null default '',
  prep_minutes integer not null default 10,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  order_number text not null unique,
  customer_id text references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text default '',
  dining_mode text not null check (dining_mode in ('dine_in', 'takeaway')),
  items jsonb not null,
  subtotal integer not null check (subtotal >= 0),
  packaging_total integer not null default 0 check (packaging_total >= 0),
  platform_fee integer not null default 2 check (platform_fee >= 0),
  total integer not null check (total >= 0),
  payment_method text not null check (payment_method in ('upi_sim', 'card_sim', 'cash_at_takeaway')),
  payment_status text not null check (payment_status in ('paid_simulated', 'unpaid_cash', 'cash_received')),
  status text not null check (status in ('new', 'confirmed', 'preparing', 'ready', 'declined', 'cancelled')),
  client_request_id text unique,
  cancelled_at timestamptz,
  cancellation_seen_by_owner boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe idempotent migration for existing Dood Supabase tables
alter table public.canteen_settings alter column platform_fee set default 2;
alter table public.canteen_settings add column if not exists canteen_status text not null default 'open';
alter table public.menu_items alter column packaging_charge set default 5;
alter table public.orders alter column platform_fee set default 2;
alter table public.orders add column if not exists customer_id text references public.customers(id) on delete set null;
alter table public.orders add column if not exists customer_phone text default '';
alter table public.orders add column if not exists client_request_id text unique;
alter table public.orders add column if not exists cancelled_at timestamptz;
alter table public.customers alter column password_hash drop not null;

create index if not exists idx_orders_status_created on public.orders (status, created_at desc);
create index if not exists idx_orders_customer_id on public.orders (customer_id);
create index if not exists idx_orders_client_req on public.orders (client_request_id);
create index if not exists idx_menu_items_category on public.menu_items (category);
create unique index if not exists idx_customers_phone_unique on public.customers (phone);
create index if not exists idx_customers_email on public.customers (lower(email));

-- Row Level Security (RLS)
-- All writes, customer OTP auth, and order reads go through server-side Vercel API routes using SUPABASE_SERVICE_ROLE_KEY.
-- Never expose SUPABASE_SERVICE_ROLE_KEY in frontend code.
alter table public.canteen_settings enable row level security;
alter table public.customers enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;

drop policy if exists "Public can read canteen settings" on public.canteen_settings;
drop policy if exists "Public can read menu items" on public.menu_items;
drop policy if exists "No direct anon access to orders" on public.orders;
drop policy if exists "No direct anon access to customers" on public.customers;

create policy "Public can read canteen settings"
  on public.canteen_settings for select
  using (true);

create policy "Public can read menu items"
  on public.menu_items for select
  using (true);

create policy "No direct anon access to orders"
  on public.orders for all
  using (false)
  with check (false);

create policy "No direct anon access to customers"
  on public.customers for all
  using (false)
  with check (false);

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';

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

alter table public.staff_accounts enable row level security;

drop policy if exists "No direct anon access to staff accounts" on public.staff_accounts;
create policy "No direct anon access to staff accounts"
  on public.staff_accounts for all
  using (false)
  with check (false);

notify pgrst, 'reload schema';
