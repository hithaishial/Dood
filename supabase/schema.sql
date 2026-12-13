-- CampusBite College Canteen Prototype — Supabase Postgres Schema & RLS Policies
-- Run this first in your Supabase Dashboard -> SQL Editor.

create table if not exists public.canteen_settings (
  id integer primary key check (id = 1),
  canteen_name text not null default 'CampusBite Canteen',
  accepting_orders boolean not null default true,
  platform_fee integer not null default 1 check (platform_fee >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  category text not null,
  description text not null default '',
  price integer not null check (price > 0),
  packaging_charge integer not null default 0 check (packaging_charge >= 0),
  is_available boolean not null default true,
  image_url text not null default '',
  prep_minutes integer not null default 10,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  order_number text not null unique,
  customer_name text not null,
  dining_mode text not null check (dining_mode in ('dine_in', 'takeaway')),
  items jsonb not null,
  subtotal integer not null check (subtotal >= 0),
  packaging_total integer not null default 0 check (packaging_total >= 0),
  platform_fee integer not null default 1 check (platform_fee >= 0),
  total integer not null check (total >= 0),
  payment_method text not null check (payment_method in ('upi_sim', 'card_sim', 'cash_at_takeaway')),
  payment_status text not null check (payment_status in ('paid_simulated', 'unpaid_cash', 'cash_received')),
  status text not null check (status in ('new', 'confirmed', 'preparing', 'ready', 'declined', 'cancelled')),
  cancellation_seen_by_owner boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_status_created on public.orders (status, created_at desc);
create index if not exists idx_menu_items_category on public.menu_items (category);

-- Row Level Security (RLS)
-- All writes and order reads go through server-side Vercel API routes using SUPABASE_SERVICE_ROLE_KEY.
-- Never expose SUPABASE_SERVICE_ROLE_KEY in frontend code.
alter table public.canteen_settings enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;

-- Drop existing policies if re-running this migration
drop policy if exists "Public can read canteen settings" on public.canteen_settings;
drop policy if exists "Public can read menu items" on public.menu_items;
drop policy if exists "No direct anon access to orders" on public.orders;

-- Allow read-only public access to menu and canteen open/paused state if anon key is ever used
create policy "Public can read canteen settings"
  on public.canteen_settings for select
  using (true);

create policy "Public can read menu items"
  on public.menu_items for select
  using (true);

-- Explicitly deny direct browser/anon access to orders table; all order reads/writes go via /api/orders
create policy "No direct anon access to orders"
  on public.orders for all
  using (false)
  with check (false);
