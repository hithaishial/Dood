'use client';

import { BellRing, CheckCircle2, Clock, PackageCheck, RotateCcw, XCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatClockTime, formatRupees, getCanteenStatus, paymentMethodLabel, timeAgo } from '@/lib/client/format';

export default function CustomerOrders({ onReorder }) {
  const {
    orders,
    menu,
    settings,
    customer,
    myOrderIds,
    justPlacedOrderId,
    setJustPlacedOrderId,
    performOrderAction,
    setCartQty,
    setDiningMode,
    showToast,
    submitting
  } = useApp();

  const cStatus = getCanteenStatus(settings);
  const trackedOrders = orders.filter(
    (o) => myOrderIds.includes(o.id) || (customer && o.customer_id === customer.id)
  );

  if (trackedOrders.length === 0) {
    return (
      <section className="max-w-xl mx-auto py-14 px-4 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mx-auto">
          <Clock className="w-7 h-7 text-slate-400" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">No orders yet</h2>
        <p className="text-xs sm:text-sm text-slate-500">Your active orders and past history will show up here.</p>
      </section>
    );
  }

  const isCompletedOrder = (o) =>
    o.status === 'ready' && !(o.payment_method === 'cash_at_takeaway' && o.payment_status === 'unpaid_cash');

  const activeOrders = trackedOrders.filter(
    (o) => !isCompletedOrder(o) && o.status !== 'cancelled' && o.status !== 'declined'
  );
  const historyOrders = trackedOrders.filter(
    (o) => isCompletedOrder(o) || o.status === 'cancelled' || o.status === 'declined'
  );

  const handleReorder = (order) => {
    if (cStatus !== 'open') {
      showToast(cStatus === 'closed' ? 'The canteen is currently closed.' : 'New orders are currently paused.', 'error');
      return;
    }
    const menuById = new Map(menu.map((m) => [m.id, m]));
    let added = 0;
    for (const it of order.items || []) {
      const m = menuById.get(it.itemId || it.menu_item_id);
      const qty = Number(it.qty ?? it.quantity ?? 0);
      if (m && m.is_available && qty > 0) {
        setCartQty(m.id, qty);
        added += qty;
      }
    }
    if (added > 0) {
      if (order.dining_mode === 'dine_in' || order.dining_mode === 'takeaway') {
        setDiningMode(order.dining_mode);
      }
      showToast(`Added ${order.order_number} items to cart.`, 'success');
      if (onReorder) onReorder();
    } else {
      showToast('Items from that order are currently unavailable.', 'error');
    }
  };

  const renderCard = (o) => {
    const isNew = o.status === 'new';
    const isAccepted = o.status === 'confirmed' || o.status === 'preparing';
    const isUnpaidCash = o.payment_method === 'cash_at_takeaway' && o.payment_status === 'unpaid_cash';
    const isCompleted = isCompletedOrder(o);
    const isReadyToCollect = o.status === 'ready' && isUnpaidCash;
    const isCancelled = o.status === 'cancelled' || o.status === 'declined';
    const stageIdx = isCompleted || isReadyToCollect ? 2 : isAccepted ? 1 : 0;

    return (
      <article key={o.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-base font-black text-slate-900">{o.order_number}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 whitespace-nowrap">
                {o.dining_mode === 'takeaway' ? 'Takeaway' : 'Dine-in'}
              </span>
              {isNew && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                  Waiting for acceptance
                </span>
              )}
              {isAccepted && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                  Accepted
                </span>
              )}
              {isReadyToCollect && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                  <PackageCheck className="w-3 h-3" /> Ready to collect
                </span>
              )}
              {isCompleted && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                  <CheckCircle2 className="w-3 h-3" /> Order completed
                </span>
              )}
              {isCancelled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
                  <XCircle className="w-3 h-3" /> Cancelled
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {timeAgo(o.created_at)} ({formatClockTime(o.created_at)}) • {paymentMethodLabel(o.payment_method)}
            </p>
          </div>
          <span className="text-base font-black text-slate-900 shrink-0 tabular-nums">{formatRupees(o.total)}</span>
        </div>

        {!isCancelled &&
          (isCompleted ? (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center gap-2 text-emerald-800 text-xs sm:text-sm font-extrabold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Order completed</span>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { idx: 1, label: 'Order accepted', Icon: CheckCircle2 },
                  { idx: 2, label: 'Ready to collect', Icon: BellRing }
                ].map(({ idx, label, Icon }) => {
                  const done = stageIdx >= idx;
                  const active = stageIdx === idx;
                  return (
                    <div key={idx} className="flex flex-col items-center text-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 border ${
                          done
                            ? 'bg-red-600 border-red-600 text-white'
                            : 'bg-slate-200 border-slate-300 text-slate-500'
                        } ${active ? 'ring-4 ring-red-100' : ''}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className={`text-[11px] font-bold leading-tight ${done ? 'text-slate-900' : 'text-slate-400'}`}>
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

        <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-3 space-y-1 text-xs sm:text-sm">
          {(o.items || []).map((it, idx) => (
            <div key={`${o.id}-${idx}`} className="flex justify-between gap-2 text-slate-800">
              <span>
                {it.qty} × {it.name}
              </span>
              <span className="text-slate-600 font-semibold tabular-nums shrink-0">
                {formatRupees(it.unitPrice * it.qty)}
              </span>
            </div>
          ))}
          <div className="pt-1.5 mt-1.5 border-t border-slate-200 text-[11px] text-slate-500 flex flex-wrap justify-between gap-2">
            <span>
              Subtotal {formatRupees(o.subtotal)}
              {o.dining_mode === 'takeaway' ? ` • Packaging ${formatRupees(o.packaging_total || 0)}` : ''} • Platform{' '}
              {formatRupees(o.platform_fee || 2)}
            </span>
            <span className="font-semibold">
              {o.payment_method === 'cash_at_takeaway'
                ? o.payment_status === 'cash_received'
                  ? 'Cash paid'
                  : 'Pay cash at counter'
                : 'Paid online'}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          {isNew && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => performOrderAction(o.id, 'cancel')}
              className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition"
            >
              Cancel order
            </button>
          )}
          {isCompleted && (
            <button
              type="button"
              disabled={cStatus !== 'open'}
              onClick={() => handleReorder(o)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 hover:text-white border border-red-200 text-red-700 text-xs font-extrabold transition disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reorder
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <section className="max-w-2xl mx-auto space-y-6">
      {justPlacedOrderId && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-bold">Order sent to the kitchen! You can cancel before the owner accepts it.</span>
          </div>
          <button
            type="button"
            onClick={() => setJustPlacedOrderId(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold text-xs shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Active Orders */}
      <div className="space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-red-600 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-600" />
          Active Orders ({activeOrders.length})
        </h2>
        {activeOrders.length > 0 ? (
          activeOrders.map(renderCard)
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-500 text-center">
            No active orders right now.
          </div>
        )}
      </div>

      {/* Completed History */}
      <div className="space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Completed History ({historyOrders.length})
        </h2>
        {historyOrders.length > 0 ? (
          historyOrders.map(renderCard)
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-500 text-center">
            Completed orders will appear here.
          </div>
        )}
      </div>
    </section>
  );
}
