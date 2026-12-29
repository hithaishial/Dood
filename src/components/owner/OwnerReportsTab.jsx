'use client';

import { useMemo, useState } from 'react';
import { Calendar, Search, TrendingUp } from 'lucide-react';
import {
  formatDateTimeShort,
  formatRupees,
  isThisMonth,
  isThisWeek,
  isThisYear,
  isToday,
  paymentBadgeInfo,
  paymentMethodLabel
} from '@/lib/client/format';

const PERIODS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'This year' }
];

const STATUS_FILTERS = [
  { id: 'all', label: 'All statuses' },
  { id: 'completed', label: 'Completed' },
  { id: 'active', label: 'Active' },
  { id: 'cancelled', label: 'Cancelled' }
];

function isValidRevenueOrder(o) {
  return !['declined', 'cancelled'].includes(o.status);
}

function isOrderCompleted(o) {
  return (
    o.status === 'ready' &&
    !(o.payment_method === 'cash_at_takeaway' && o.payment_status === 'unpaid_cash')
  );
}

function matchPeriod(iso, period) {
  if (period === 'today') return isToday(iso);
  if (period === 'week') return isThisWeek(iso);
  if (period === 'month') return isThisMonth(iso);
  if (period === 'year') return isThisYear(iso);
  return true;
}

function orderStatusBadge(order) {
  if (order.status === 'cancelled') {
    return { text: 'Cancelled', cls: 'bg-red-50 text-red-700 border-red-200' };
  }
  if (order.status === 'declined') {
    return { text: 'Declined', cls: 'bg-red-50 text-red-700 border-red-200' };
  }
  if (isOrderCompleted(order)) {
    return { text: 'Completed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (order.status === 'ready') {
    return { text: 'Ready • Unpaid cash', cls: 'bg-amber-50 text-amber-900 border-amber-300' };
  }
  if (order.status === 'confirmed' || order.status === 'preparing') {
    return { text: 'Preparing', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
  return { text: 'New', cls: 'bg-red-100 text-red-800 border-red-200' };
}

export default function OwnerReportsTab({ orders = [] }) {
  const [period, setPeriod] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const summary = useMemo(() => {
    const valid = orders.filter(isValidRevenueOrder);
    const calc = (list) => ({
      total: list.reduce((sum, o) => sum + Number(o.total || 0), 0),
      count: list.length
    });
    return {
      daily: calc(valid.filter((o) => isToday(o.created_at))),
      weekly: calc(valid.filter((o) => isThisWeek(o.created_at))),
      monthly: calc(valid.filter((o) => isThisMonth(o.created_at))),
      yearly: calc(valid.filter((o) => isThisYear(o.created_at)))
    };
  }, [orders]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .filter((o) => {
        if (!matchPeriod(o.created_at, period)) return false;
        if (statusFilter === 'completed' && !isOrderCompleted(o)) return false;
        if (statusFilter === 'cancelled' && !['cancelled', 'declined'].includes(o.status)) return false;
        if (statusFilter === 'active' && (isOrderCompleted(o) || ['cancelled', 'declined'].includes(o.status))) {
          return false;
        }
        if (!q) return true;
        const itemText = (o.items || []).map((i) => i.name || '').join(' ').toLowerCase();
        return (
          String(o.order_number || '').toLowerCase().includes(q) ||
          String(o.customer_name || '').toLowerCase().includes(q) ||
          String(o.customer_phone || '').toLowerCase().includes(q) ||
          itemText.includes(q)
        );
      });
  }, [orders, period, statusFilter, search]);

  const periodTotal = filteredHistory
    .filter(isValidRevenueOrder)
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  return (
    <div className="space-y-4">
      {/* Daily, Weekly, Monthly, Yearly Revenue Cards */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-red-600" />
            Revenue Summary
          </h2>
          <span className="text-[11px] font-semibold text-slate-500">Resets daily at midnight</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: 'today', label: 'Daily (Today)', data: summary.daily, accent: true },
            { id: 'week', label: 'Weekly', data: summary.weekly, accent: false },
            { id: 'month', label: 'Monthly', data: summary.monthly, accent: false },
            { id: 'year', label: 'Yearly', data: summary.yearly, accent: false }
          ].map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setPeriod(card.id)}
              className={`text-left rounded-2xl border p-3.5 shadow-sm transition ${
                period === card.id
                  ? 'border-red-500 bg-red-50/70 ring-2 ring-red-100'
                  : card.accent
                    ? 'border-red-200 bg-white hover:border-red-300'
                    : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{card.label}</p>
              <p className={`text-xl font-black mt-1 tabular-nums ${card.accent ? 'text-red-600' : 'text-slate-900'}`}>
                {formatRupees(card.data.total)}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5 tabular-nums">
                {card.data.count} {card.data.count === 1 ? 'order' : 'orders'}
              </p>
            </button>
          ))}
        </div>

        <p className="text-[11px] text-slate-500 px-0.5">
          Calculated from valid orders (excludes cancelled &amp; declined orders). Shows total order revenue — net profit
          differs if ingredient costs are not tracked.
        </p>
      </section>

      {/* Full Order History */}
      <section className="space-y-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-red-600" />
              All Order History
            </h2>
            <span className="text-xs font-extrabold text-slate-700 tabular-nums">
              {filteredHistory.length} {filteredHistory.length === 1 ? 'order' : 'orders'} • {formatRupees(periodTotal)}
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer, phone, or item..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition ${
                  period === p.id
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {STATUS_FILTERS.map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => setStatusFilter(sf.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border transition ${
                  statusFilter === sf.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No orders match this filter.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredHistory.map((order) => {
              const sBadge = orderStatusBadge(order);
              const payBadge = paymentBadgeInfo(order);
              return (
                <article
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-black text-slate-900">{order.order_number}</span>
                        <span className="text-xs font-bold text-slate-700 truncate">• {order.customer_name}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${sBadge.cls}`}>
                          {sBadge.text}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {order.dining_mode === 'takeaway' ? 'Takeaway' : 'Dine-in'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {formatDateTimeShort(order.created_at)} • {paymentMethodLabel(order.payment_method)}
                        {order.customer_phone ? ` • ${order.customer_phone}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-black text-slate-900 tabular-nums">{formatRupees(order.total)}</p>
                      <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${payBadge.cls}`}>
                        {payBadge.text}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                    {(order.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ') || 'No items'}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
