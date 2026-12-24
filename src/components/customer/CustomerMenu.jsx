'use client';

import { useState } from 'react';
import { Clock, LayoutGrid, Minus, Plus, RotateCcw, Search, SearchX } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORY_PLATE_IMAGES, CATEGORY_SHORT_LABELS } from '@/lib/client/constants';
import { formatClockTime, formatRupees, getCanteenStatus } from '@/lib/client/format';

export default function CustomerMenu({ onOpenCart }) {
  const {
    menu,
    orders,
    customer,
    myOrderIds,
    cart,
    setCartQty,
    setDiningMode,
    diningMode,
    settings,
    loading,
    showToast
  } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(menu.map((m) => m.category)))];
  const q = searchQuery.trim().toLowerCase();
  const filteredMenu = menu.filter((item) => {
    const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchQ =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const cStatus = getCanteenStatus(settings);

  // Real-data-only "Reorder your last order" derived strictly from the signed-in customer's orders
  const myOrders = orders.filter(
    (o) => myOrderIds.includes(o.id) || (customer && o.customer_id === customer.id)
  );
  const completedOrders = myOrders.filter(
    (o) => o.status === 'ready' && !(o.payment_method === 'cash_at_takeaway' && o.payment_status === 'unpaid_cash')
  );
  const lastOrder =
    completedOrders[0] ||
    myOrders.find((o) => o.status !== 'cancelled' && o.status !== 'declined') ||
    null;

  const handleReorder = (order) => {
    if (cStatus !== 'open') {
      showToast(cStatus === 'closed' ? 'The canteen is currently closed.' : 'New orders are currently paused.', 'error');
      return;
    }
    const menuById = new Map(menu.map((m) => [m.id, m]));
    let added = 0;
    let skipped = 0;
    for (const it of order.items || []) {
      const m = menuById.get(it.itemId || it.menu_item_id);
      const qty = Number(it.qty ?? it.quantity ?? 0);
      if (m && m.is_available && qty > 0) {
        setCartQty(m.id, qty);
        added += qty;
      } else {
        skipped += 1;
      }
    }
    if (added > 0) {
      if (order.dining_mode === 'dine_in' || order.dining_mode === 'takeaway') {
        setDiningMode(order.dining_mode);
      }
      showToast(
        skipped > 0
          ? `Added ${added} item(s) to cart (${skipped} currently unavailable).`
          : `Added ${order.order_number} items to cart.`,
        'success'
      );
      if (onOpenCart) onOpenCart();
    } else {
      showToast('Items from that order are currently unavailable.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Search directly below header */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search dosa, biryani, roll, coffee..."
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-slate-200 shadow-sm text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500"
        />
      </div>

      {/* Clearly grouped categories with realistic plated icons */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Categories</h2>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="text-xs font-bold text-red-600 hover:underline"
            >
              Show all
            </button>
          )}
        </div>
        <div
          className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Filter menu by dish category"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            const img = CATEGORY_PLATE_IMAGES[cat];
            const label = CATEGORY_SHORT_LABELS[cat] || cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-none"
              >
                <div
                  className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full overflow-hidden flex items-center justify-center transition border-2 ${
                    active
                      ? 'bg-red-50 border-red-600 shadow-md'
                      : 'bg-white border-slate-200 shadow-sm group-hover:border-red-300'
                  }`}
                >
                  {img ? (
                    <img src={img} alt={label} className="w-full h-full object-cover" />
                  ) : (
                    <LayoutGrid className={`w-6 h-6 ${active ? 'text-red-600' : 'text-slate-600'}`} />
                  )}
                </div>
                <span className={`text-xs font-bold whitespace-nowrap ${active ? 'text-red-600' : 'text-slate-700'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Real-data-only "Reorder your last order" card (hidden if customer has no past orders) */}
      {lastOrder && !q && selectedCategory === 'All' && (
        <section className="bg-white rounded-2xl border border-red-100 shadow-sm p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap">
                <RotateCcw className="w-3 h-3" /> Reorder your last order
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                {lastOrder.order_number} • {formatClockTime(lastOrder.created_at)}
              </span>
            </div>
            <p className="text-sm font-extrabold text-slate-900 truncate">
              {(lastOrder.items || []).map((i) => `${i.qty} × ${i.name}`).join(', ')}
            </p>
            <p className="text-xs text-slate-500">
              {formatRupees(lastOrder.total)} • {lastOrder.dining_mode === 'takeaway' ? 'Takeaway' : 'Dine-in'}
            </p>
          </div>
          <button
            type="button"
            disabled={cStatus !== 'open'}
            onClick={() => handleReorder(lastOrder)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white text-xs font-extrabold whitespace-nowrap shrink-0 shadow-sm transition"
          >
            Reorder • {formatRupees(lastOrder.total)}
          </button>
        </section>
      )}

      {/* Menu Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            {selectedCategory === 'All' ? 'Freshly made today' : selectedCategory}{' '}
            <span className="text-slate-400 font-semibold">({filteredMenu.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex gap-3 animate-pulse">
                <div className="w-24 h-24 rounded-2xl bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-full" />
                  <div className="h-6 bg-slate-200 rounded w-1/3 mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredMenu.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <SearchX className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">No menu items match your search</h3>
            <p className="text-xs text-slate-500">Try a different keyword or clear the category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredMenu.map((item) => {
              const qty = cart[item.id] || 0;
              const disabledAdd = !item.is_available || cStatus !== 'open';
              return (
                <article
                  key={item.id}
                  className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 flex gap-3 ${
                    !item.is_available ? 'opacity-65' : 'hover:shadow-md transition'
                  }`}
                >
                  <img
                    src={item.image_url || '/images/samosa-plate.jpg'}
                    alt={item.name}
                    className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-slate-200"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900 leading-snug">{item.name}</h3>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0">
                          <Clock className="w-3 h-3" /> {item.prep_minutes || 8}m
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2.5">
                      <div className="min-w-0">
                        <span className="text-base font-black text-slate-900 tabular-nums">
                          {formatRupees(item.price)}
                        </span>
                        {!item.is_available ? (
                          <span className="block text-[10px] font-bold text-red-600">Sold out</span>
                        ) : diningMode === 'takeaway' && Number(item.packaging_charge || 0) > 0 ? (
                          <span className="block text-[10px] text-slate-400">
                            +{formatRupees(item.packaging_charge)} pkg
                          </span>
                        ) : null}
                      </div>

                      {!item.is_available ? (
                        <span className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-[11px] font-bold whitespace-nowrap shrink-0">
                          Unavailable
                        </span>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          disabled={disabledAdd}
                          onClick={() => setCartQty(item.id, 1)}
                          className="px-4 py-1.5 rounded-xl bg-red-50 hover:bg-red-600 disabled:opacity-50 text-red-700 hover:text-white border border-red-200 font-extrabold text-xs whitespace-nowrap shrink-0 transition"
                        >
                          + Add
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-red-600 text-white rounded-xl px-1.5 py-1 shadow-sm shrink-0">
                          <button
                            type="button"
                            onClick={() => setCartQty(item.id, -1)}
                            aria-label={`Remove one ${item.name}`}
                            className="w-6 h-6 rounded-lg hover:bg-white/20 flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-black min-w-[16px] text-center tabular-nums">{qty}</span>
                          <button
                            type="button"
                            disabled={cStatus !== 'open'}
                            onClick={() => setCartQty(item.id, 1)}
                            aria-label={`Add one more ${item.name}`}
                            className="w-6 h-6 rounded-lg hover:bg-white/20 disabled:opacity-50 flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
