'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Info, LogOut, Search, ShieldCheck } from 'lucide-react';
import DoodLogo from '@/components/DoodLogo';
import { apiRequest } from '@/lib/client/api';
import { PLATFORM_FEE } from '@/lib/client/constants';
import { formatDateTimeShort, formatRupees, getCanteenStatus } from '@/lib/client/format';

export default function AdminDashboard() {
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [settings, setSettings] = useState({ canteen_name: 'Dood', accepting_orders: true, canteen_status: 'open', platform_fee: PLATFORM_FEE });
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dbCustomers, setDbCustomers] = useState([]);
  const [customer] = useState(null);

  const [tab, setTab] = useState('orders'); // 'orders' | 'customers' | 'owners'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [customDate, setCustomDate] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiRequest('/api/admin/overview', { method: 'GET' });
      setSettings(data.settings || { canteen_name: 'Dood', accepting_orders: true, canteen_status: 'open', platform_fee: PLATFORM_FEE });
      setMenu(data.menu || []);
      setOrders(data.orders || []);
      setDbCustomers(data.customers || []);
      setAdminAuthenticated(true);
    } catch (err) {
      if (err.status === 401) {
        setAdminAuthenticated(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest('/api/admin/auth', { method: 'GET' });
        if (!active) return;
        const ok = Boolean(res && res.adminAuthenticated);
        setAdminAuthenticated(ok);
        if (ok) await loadOverview();
      } catch {
        if (active) setAdminAuthenticated(false);
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadOverview]);

  useEffect(() => {
    if (!adminAuthenticated) return;
    const id = setInterval(() => {
      loadOverview();
    }, 5000);
    return () => clearInterval(id);
  }, [adminAuthenticated, loadOverview]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (!passcode.trim()) return;
    setAuthBusy(true);
    setAuthError('');
    try {
      await apiRequest('/api/admin/auth', {
        method: 'POST',
        body: JSON.stringify({ passcode: passcode.trim() })
      });
      setPasscode('');
      setAdminAuthenticated(true);
      await loadOverview();
    } catch (err) {
      setAuthError(err.message || 'Incorrect admin passcode.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminSignOut = async () => {
    try {
      await apiRequest('/api/admin/auth', { method: 'DELETE' });
    } catch {}
    setAdminAuthenticated(false);
    setOrders([]);
    setDbCustomers([]);
  };

  const { allOrders, allCustomers, allOwners } = useMemo(() => {
    const canteenName = (settings && settings.canteen_name) || 'Dood Campus Canteen';
    const menuMap = new Map(menu.map((m) => [m.id, m]));

    const currentOrders = orders.map((o) => {
      const items = (o.items || []).map((it) => {
        const menuMatch = menuMap.get(it.itemId || it.menu_item_id);
        const unitPrice = Number(it.unitPrice ?? it.unit_price ?? (menuMatch ? menuMatch.price : 0));
        const qty = Number(it.qty ?? it.quantity ?? 0);
        return {
          name: it.name || (menuMatch ? menuMatch.name : 'Item'),
          quantity: qty,
          unit_price: unitPrice,
          line_total: unitPrice * qty
        };
      });
      const paymentLabel =
        o.payment_method === 'upi_sim'
          ? 'UPI'
          : o.payment_method === 'card_sim'
            ? 'Credit / Debit Card'
            : o.payment_method === 'cash_at_takeaway'
              ? 'Cash at takeaway (CAT)'
              : o.payment_method || 'UPI';
      const paymentStatus =
        o.payment_status === 'cash_received'
          ? 'Cash Collected'
          : o.payment_status === 'unpaid_cash'
            ? 'Unpaid (Cash)'
            : o.payment_status === 'paid_simulated'
              ? 'Paid'
              : o.payment_status || 'Paid';

      const acceptedAt =
        o.accepted_at ||
        (['confirmed', 'preparing', 'ready'].includes(o.status) ? o.updated_at || o.created_at : null);
      const readyAt = o.ready_at || (o.status === 'ready' ? o.updated_at || o.created_at : null);
      const cashCollectedAt =
        o.cash_collected_at || (o.payment_status === 'cash_received' ? o.updated_at || o.created_at : null);

      return {
        id: o.order_number || o.id,
        source: 'current',
        customer_name: o.customer_name || 'Guest',
        customer_phone: o.customer_phone || 'Not provided',
        owner_canteen: canteenName,
        items,
        subtotal: Number(o.subtotal || items.reduce((s, i) => s + i.line_total, 0)),
        packaging_fee: Number(o.packaging_total ?? o.packaging_fee ?? 0),
        platform_fee: Number(o.platform_fee ?? PLATFORM_FEE),
        total: Number(o.total || 0),
        dining_mode: o.dining_mode === 'takeaway' ? 'Takeaway' : 'Dine-in',
        payment_method: o.payment_method || 'upi_sim',
        payment_label: paymentLabel,
        payment_status: paymentStatus,
        status: o.status || 'new',
        created_at: o.created_at,
        accepted_at: acceptedAt,
        ready_at: readyAt,
        cash_collected_at: cashCollectedAt
      };
    });

    const now = Date.now();
    const sampleOrders = [
      {
        id: 'SAMPLE-1042',
        source: 'sample',
        customer_name: 'Aarav Mehta',
        customer_phone: '9845011223',
        owner_canteen: 'North Block Café (Sample)',
        items: [
          { name: 'Cold Coffee', quantity: 2, unit_price: 55, line_total: 110 },
          { name: 'Grilled Sandwich', quantity: 1, unit_price: 75, line_total: 75 }
        ],
        subtotal: 185,
        packaging_fee: 15,
        platform_fee: 2,
        total: 202,
        dining_mode: 'Takeaway',
        payment_method: 'cash_at_takeaway',
        payment_label: 'Cash at takeaway (CAT)',
        payment_status: 'Cash Collected',
        status: 'ready',
        created_at: new Date(now - 35 * 60 * 1000).toISOString(),
        accepted_at: new Date(now - 32 * 60 * 1000).toISOString(),
        ready_at: new Date(now - 14 * 60 * 1000).toISOString(),
        cash_collected_at: new Date(now - 10 * 60 * 1000).toISOString()
      },
      {
        id: 'SAMPLE-1039',
        source: 'sample',
        customer_name: 'Sneha Rao',
        customer_phone: '9900112233',
        owner_canteen: 'Night Canteen Express (Sample)',
        items: [{ name: 'Veg Biryani', quantity: 1, unit_price: 110, line_total: 110 }],
        subtotal: 110,
        packaging_fee: 0,
        platform_fee: 2,
        total: 112,
        dining_mode: 'Dine-in',
        payment_method: 'cash_at_takeaway',
        payment_label: 'Cash at takeaway (CAT)',
        payment_status: 'Unpaid (Cash)',
        status: 'cancelled',
        created_at: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
        accepted_at: null,
        ready_at: null,
        cash_collected_at: null
      }
    ];

    const combinedOrders = [...currentOrders, ...sampleOrders].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    const custMap = new Map();
    for (const c of dbCustomers) {
      custMap.set(c.phone || c.name, {
        name: c.name,
        phone: c.phone || '—',
        email: c.email || '—',
        orders: 0,
        spend: 0,
        source: 'current'
      });
    }
    if (customer) {
      custMap.set(customer.phone || customer.name, {
        name: customer.name,
        phone: customer.phone || '—',
        email: customer.email || '—',
        orders: 0,
        spend: 0,
        source: 'current'
      });
    }
    for (const o of currentOrders) {
      const key = o.customer_phone && o.customer_phone !== 'Not provided' ? o.customer_phone : o.customer_name;
      const cur = custMap.get(key) || {
        name: o.customer_name,
        phone: o.customer_phone,
        email: '—',
        orders: 0,
        spend: 0,
        source: 'current'
      };
      cur.orders += 1;
      if (o.status !== 'cancelled') cur.spend += o.total;
      custMap.set(key, cur);
    }

    const combinedCustomers = [
      ...custMap.values(),
      { name: 'Aarav Mehta', phone: '9845011223', email: 'aarav@campus.edu', orders: 1, spend: 202, source: 'sample' },
      { name: 'Sneha Rao', phone: '9900112233', email: 'sneha@campus.edu', orders: 1, spend: 0, source: 'sample' }
    ];

    const cStatus = getCanteenStatus(settings);
    const combinedOwners = [
      {
        canteen: canteenName,
        owner_name: 'Primary Canteen Owner',
        menu_count: menu.length,
        order_count: currentOrders.length,
        status: cStatus === 'open' ? 'Open' : cStatus === 'closed' ? 'Closed' : 'Paused',
        source: 'current'
      },
      { canteen: 'North Block Café', owner_name: 'Rohan Kulkarni', menu_count: 14, order_count: 1, status: 'Open', source: 'sample' },
      { canteen: 'Night Canteen Express', owner_name: 'Meera Nair', menu_count: 9, order_count: 1, status: 'Paused', source: 'sample' }
    ];

    return { allOrders: combinedOrders, allCustomers: combinedCustomers, allOwners: combinedOwners };
  }, [settings, menu, orders, dbCustomers, customer]);

  const q = search.trim().toLowerCase();
  const todayStr = new Date().toISOString().slice(0, 10);
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const filteredOrders = allOrders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    const createdIso = String(o.created_at || '');
    if (dateFilter === 'today' && !createdIso.startsWith(todayStr)) return false;
    if (dateFilter === '7d' && new Date(createdIso).getTime() < sevenDaysAgo) return false;
    if (dateFilter === 'custom' && customDate && !createdIso.startsWith(customDate)) return false;
    if (q) {
      const hay = [
        o.id,
        o.customer_name,
        o.customer_phone,
        o.owner_canteen,
        o.status,
        o.dining_mode,
        o.payment_label,
        ...o.items.map((i) => i.name)
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredCustomers = allCustomers.filter((c) =>
    !q ? true : `${c.name} ${c.phone} ${c.email} ${c.source}`.toLowerCase().includes(q)
  );
  const filteredOwners = allOwners.filter((ow) =>
    !q ? true : `${ow.canteen} ${ow.owner_name} ${ow.status} ${ow.source}`.toLowerCase().includes(q)
  );

  const counts = {
    total: allOrders.length,
    active: allOrders.filter((o) => ['new', 'confirmed', 'preparing'].includes(o.status)).length,
    ready: allOrders.filter((o) => o.status === 'ready').length,
    cancelled: allOrders.filter((o) => o.status === 'cancelled').length,
    revenue: allOrders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)
  };

  const statusBadge = (st) => {
    if (st === 'new') return 'bg-amber-100 text-amber-800 border-amber-300';
    if (st === 'confirmed' || st === 'preparing') return 'bg-blue-100 text-blue-800 border-blue-300';
    if (st === 'ready') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (st === 'cancelled') return 'bg-red-100 text-red-800 border-red-300';
    return 'bg-slate-100 text-slate-700 border-slate-300';
  };
  const statusLabel = (st) =>
    st === 'confirmed' || st === 'preparing' ? 'Accepted' : st.charAt(0).toUpperCase() + st.slice(1);

  if (!authChecked) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-600 text-sm p-6">
        Checking admin session...
      </div>
    );
  }

  if (!adminAuthenticated) {
    return (
      <div className="flex-1 bg-slate-50 flex items-center justify-center p-4">
        <form
          onSubmit={handleAdminLogin}
          className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <DoodLogo className="w-10 h-10" />
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 leading-tight">Dood Admin</h1>
              <p className="text-xs text-slate-500">Sign in to access /api/admin/overview</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="admin-passcode" className="text-xs font-bold text-slate-700">
              Admin Passcode
            </label>
            <input
              id="admin-passcode"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter admin passcode"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
              autoFocus
            />
          </div>
          {authError && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={authBusy}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            {authBusy ? 'Signing in...' : 'Sign in as Admin'}
          </button>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Uses a separate <code className="bg-slate-100 px-1 rounded">ADMIN_PASSCODE</code> configured on the server.
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 text-slate-900 pb-16">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <DoodLogo className="w-8 h-8" />
            <div className="leading-none">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">Dood Admin</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-900 text-white whitespace-nowrap shrink-0">
                  <ShieldCheck className="w-2.5 h-2.5" /> Private
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Cross-app overview of Customers, Owners &amp; Orders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200" role="tablist">
            {[
              { id: 'orders', label: `Orders (${allOrders.length})` },
              { id: 'customers', label: `Customers (${allCustomers.length})` },
              { id: 'owners', label: `Owners (${allOwners.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
            <button
              type="button"
              onClick={handleAdminSignOut}
              title="Sign out"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 pt-4 sm:pt-5 space-y-4">
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>App-Wide Overview:</strong> Shows current app records alongside clearly badged <strong>Sample</strong>{' '}
            placeholder entries for multi-canteen illustration.
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
          <div className="p-3 rounded-xl bg-white border border-slate-200">
            <p className="text-[11px] font-bold uppercase text-slate-500">Total Orders</p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">{counts.total}</p>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-200">
            <p className="text-[11px] font-bold uppercase text-slate-500">Active (New/Acc.)</p>
            <p className="text-xl font-extrabold text-blue-700 mt-0.5">{counts.active}</p>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-200">
            <p className="text-[11px] font-bold uppercase text-slate-500">Ready</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-0.5">{counts.ready}</p>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-200">
            <p className="text-[11px] font-bold uppercase text-slate-500">Cancelled</p>
            <p className="text-xl font-extrabold text-red-700 mt-0.5">{counts.cancelled}</p>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-200 col-span-2 sm:col-span-1">
            <p className="text-[11px] font-bold uppercase text-slate-500">Gross Volume</p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">{formatRupees(counts.revenue)}</p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col md:flex-row gap-2.5 md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, customer, canteen, item..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-red-500"
            />
          </div>
          {tab === 'orders' && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800"
              >
                <option value="all">All statuses</option>
                <option value="new">New</option>
                <option value="confirmed">Accepted</option>
                <option value="ready">Ready</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800"
              >
                <option value="all">All dates</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 days</option>
                <option value="custom">Specific date</option>
              </select>
              {dateFilter === 'custom' && (
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800"
                />
              )}
              {(q || statusFilter !== 'all' || dateFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                    setDateFilter('all');
                    setCustomDate('');
                  }}
                  className="px-2.5 py-2 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50"
                >
                  Reset
                </button>
              )}
            </div>
          )}
        </div>

        {tab === 'orders' && (
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-white border border-slate-200 text-sm text-slate-500">
                No orders match the current filters.
              </div>
            ) : (
              filteredOrders.map((o) => (
                <div key={`${o.source}-${o.id}`} className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-slate-900">#{o.id}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge(o.status)}`}>
                        {statusLabel(o.status)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                        {o.dining_mode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          o.source === 'sample'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        {o.source === 'sample' ? 'Sample' : 'Current Data'}
                      </span>
                    </div>
                    
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                    <div>
                      <span className="font-bold text-slate-800">Customer:</span> {o.customer_name} ({o.customer_phone})
                    </div>
                    <div>
                      <span className="font-bold text-slate-800">Owner / Canteen:</span> {o.owner_canteen}
                    </div>
                    <div>
                      <span className="font-bold text-slate-800">Payment:</span> {o.payment_label} ·{' '}
                      <span className="font-semibold">{o.payment_status}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
                    <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 flex justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      <span>Item</span>
                      <span>Amount</span>
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                      {o.items.map((it, idx) => (
                        <div key={`${o.id}-it-${idx}`} className="px-3.5 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900">{it.quantity} × {it.name}</span>
                            <span className="text-slate-400 ml-1.5 whitespace-nowrap">{formatRupees(it.unit_price)} each</span>
                          </div>
                          <span className="font-bold text-slate-900 tabular-nums shrink-0">{formatRupees(it.line_total)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="bg-slate-50/70 border-t border-slate-200 px-3.5 py-2.5 space-y-1.5 tabular-nums">
                      <div className="flex justify-between text-slate-600">
                        <span>Item subtotal</span>
                        <span className="font-semibold text-slate-800">{formatRupees(o.subtotal)}</span>
                      </div>
                      {o.dining_mode === 'Takeaway' && (
                        <div className="flex justify-between text-slate-600">
                          <span>Takeaway packaging</span>
                          <span className="font-semibold text-slate-800">{formatRupees(o.packaging_fee)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>Platform fee</span>
                        <span className="font-semibold text-slate-800">{formatRupees(o.platform_fee)}</span>
                      </div>
                      <div className="pt-2 mt-1 border-t border-dashed border-slate-300 flex items-center justify-between text-sm">
                        <span className="font-black text-slate-900">Total Bill</span>
                        <span className="font-black text-red-600 text-base">{formatRupees(o.total)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-xs">
                    <div className="mt-2 pt-2 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/80">
                        <p className="font-bold text-slate-500 uppercase text-[10px]">Ordered at</p>
                        <p className="font-semibold text-slate-800 mt-0.5">{formatDateTimeShort(o.created_at)}</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/80">
                        <p className="font-bold text-slate-500 uppercase text-[10px]">Accepted at</p>
                        <p className="font-semibold text-slate-800 mt-0.5">{formatDateTimeShort(o.accepted_at)}</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/80">
                        <p className="font-bold text-slate-500 uppercase text-[10px]">Ready at</p>
                        <p className="font-semibold text-slate-800 mt-0.5">{formatDateTimeShort(o.ready_at)}</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/80">
                        <p className="font-bold text-slate-500 uppercase text-[10px]">Cash collected at</p>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {o.cash_collected_at
                            ? formatDateTimeShort(o.cash_collected_at)
                            : o.payment_method === 'cash_at_takeaway'
                              ? 'Pending'
                              : 'N/A (Online)'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'customers' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredCustomers.map((c, idx) => (
              <div key={`${c.phone}-${idx}`} className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-slate-900 text-sm">{c.name}</p>
                    <p className="text-xs text-slate-600">{c.phone}</p>
                    {c.email && c.email !== '—' && <p className="text-[11px] text-slate-500">{c.email}</p>}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      c.source === 'sample'
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {c.source === 'sample' ? 'Sample' : 'Current Data'}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Orders: <strong className="text-slate-900">{c.orders}</strong>
                  </span>
                  <span>
                    Total spend: <strong className="text-slate-900">{formatRupees(c.spend)}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'owners' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {filteredOwners.map((ow, idx) => (
              <div key={`${ow.canteen}-${idx}`} className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-slate-900 text-sm">{ow.canteen}</p>
                    <p className="text-xs text-slate-600">{ow.owner_name}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      ow.source === 'sample'
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {ow.source === 'sample' ? 'Sample' : 'Current Data'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      ow.status === 'Open' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {ow.status}
                  </span>
                  <span className="text-slate-600">
                    {ow.menu_count} menu items · {ow.order_count} orders
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
