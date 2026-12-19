'use client';

import { BellRing, CheckCircle2, Clock, PackageCheck, XCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatClockTime, formatRupees, paymentMethodLabel, timeAgo } from '@/lib/client/format';

export default function CustomerOrders() {
  const {
    orders,
    customer,
    myOrderIds,
    justPlacedOrderId,
    setJustPlacedOrderId,
    performOrderAction,
    submitting
  } = useApp();

  const trackedOrders = orders.filter(
    (o) => myOrderIds.includes(o.id) || (customer && o.customer_id === customer.id)
  );

  if (trackedOrders.length === 0) {
    return (
      <section className="max-w-xl mx-auto py-14 px-4 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
          <Clock className="w-7 h-7 text-zinc-500" />
        </div>
        <h2 className="text-lg font-extrabold text-white">No orders yet</h2>
        <p className="text-xs sm:text-sm text-zinc-400">Your placed orders and live status updates will show up here.</p>
      </section>
    );
  }

  return (
    <section className="max-w-2xl mx-auto space-y-3.5">
      <h2 className="text-base sm:text-lg font-extrabold text-white">My Orders</h2>

      {justPlacedOrderId && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-bold">Order sent to the kitchen! You can cancel before the owner accepts it.</span>
          </div>
          <button
            type="button"
            onClick={() => setJustPlacedOrderId(null)}
            className="text-emerald-300 hover:text-white font-bold text-xs shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {trackedOrders.map((o) => {
        const isNew = o.status === 'new';
        const isAccepted = o.status === 'confirmed' || o.status === 'preparing';
        const isUnpaidCash = o.payment_method === 'cash_at_takeaway' && o.payment_status === 'unpaid_cash';
        const isCompleted = o.status === 'ready' && !isUnpaidCash;
        const isReadyToCollect = o.status === 'ready' && isUnpaidCash;
        const isCancelled = o.status === 'cancelled' || o.status === 'declined';
        const stageIdx = isCompleted || isReadyToCollect ? 2 : isAccepted ? 1 : 0;

        return (
          <article key={o.id} className="rounded-2xl bg-[#15151a] border border-zinc-800 p-4 space-y-3 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-base font-black text-white">{o.order_number}</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-zinc-800 text-zinc-200">
                    {o.dining_mode === 'takeaway' ? 'Takeaway' : 'Dine-in'}
                  </span>
                  {isNew && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Waiting for acceptance
                    </span>
                  )}
                  {isAccepted && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      Accepted
                    </span>
                  )}
                  {isReadyToCollect && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      <PackageCheck className="w-3 h-3" /> Ready to collect
                    </span>
                  )}
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" /> Order completed
                    </span>
                  )}
                  {isCancelled && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500/20 text-red-300 border border-red-500/30">
                      <XCircle className="w-3 h-3" /> Cancelled
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {timeAgo(o.created_at)} ({formatClockTime(o.created_at)}) • {paymentMethodLabel(o.payment_method)}
                </p>
              </div>
              <span className="text-base font-black text-white shrink-0">{formatRupees(o.total)}</span>
            </div>

            {!isCancelled && (
              isCompleted ? (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center gap-2 text-emerald-200 text-xs sm:text-sm font-extrabold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>Order completed</span>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-black/50 border border-zinc-800/90">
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
                              done ? 'bg-red-600 border-red-500 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-500'
                            } ${active ? 'ring-4 ring-red-600/25' : ''}`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className={`text-[11px] font-bold leading-tight ${done ? 'text-white' : 'text-zinc-400'}`}>
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
            )}

            <div className="bg-black/50 rounded-xl border border-zinc-800/80 p-3 space-y-1 text-xs sm:text-sm">
              {(o.items || []).map((it, idx) => (
                <div key={`${o.id}-${idx}`} className="flex justify-between text-zinc-200">
                  <span>
                    {it.qty} × {it.name}
                  </span>
                  <span className="text-zinc-400 font-semibold">{formatRupees(it.unitPrice * it.qty)}</span>
                </div>
              ))}
              <div className="pt-1.5 mt-1.5 border-t border-zinc-800 text-[11px] text-zinc-400 flex flex-wrap justify-between gap-2">
                <span>
                  Subtotal {formatRupees(o.subtotal)} • Packaging {formatRupees(o.packaging_total || 0)} • Platform{' '}
                  {formatRupees(o.platform_fee || 2)}
                </span>
                <span>
                  {o.payment_method === 'cash_at_takeaway'
                    ? o.payment_status === 'cash_received'
                      ? 'Cash paid'
                      : 'Pay cash at counter'
                    : 'Paid online'}
                </span>
              </div>
            </div>

            {isNew && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => performOrderAction(o.id, 'cancel')}
                  className="px-3.5 py-2 rounded-xl border border-red-800 bg-red-950/60 hover:bg-red-900/60 text-red-200 text-xs font-bold"
                >
                  Cancel order
                </button>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
