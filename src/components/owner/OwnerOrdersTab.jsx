'use client';

import { Banknote, Check, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatClockTime, formatRupees, paymentBadgeInfo, paymentMethodLabel, timeAgo } from '@/lib/client/format';

export default function OwnerOrdersTab({ orders, currentTab }) {
  const { performOrderAction, submitting } = useApp();

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto mb-2.5" />
        <h2 className="text-base font-extrabold text-slate-900">
          {currentTab === 'orders' ? 'No active orders right now' : 'No completed orders yet'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {currentTab === 'orders'
            ? 'New customer orders will appear right here.'
            : 'Orders move here once they are ready and paid.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {orders.map((order) => {
        const payBadge = paymentBadgeInfo(order);
        const isNew = order.status === 'new';
        const isAccepted = order.status === 'confirmed' || order.status === 'preparing';
        const isReadyAwaitingCash =
          order.status === 'ready' &&
          order.payment_method === 'cash_at_takeaway' &&
          order.payment_status === 'unpaid_cash';
        const isCompleted = currentTab === 'completed';
        const showCashBtn =
          !isCompleted &&
          order.payment_method === 'cash_at_takeaway' &&
          order.payment_status === 'unpaid_cash' &&
          (isAccepted || isReadyAwaitingCash);

        const cardClasses = isNew
          ? 'bg-red-50/60 rounded-2xl border-2 border-red-500 ring-4 ring-red-100 shadow-md p-5 space-y-3.5'
          : isReadyAwaitingCash
            ? 'bg-amber-50/40 rounded-2xl border-2 border-amber-300 shadow-sm p-4 space-y-3'
            : 'bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3';

        return (
          <article key={order.id} className={cardClasses}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  {isNew ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wide bg-red-600 text-white shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      New order
                    </span>
                  ) : isAccepted ? (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      Accepted
                    </span>
                  ) : isReadyAwaitingCash ? (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                      Ready • Collect cash
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Completed
                    </span>
                  )}
                  <span className={`${isNew ? 'text-xl' : 'text-base sm:text-lg'} font-black text-slate-900`}>
                    {order.order_number}
                  </span>
                  <span className={`${isNew ? 'text-base' : 'text-sm'} font-bold text-slate-800`}>
                    • {order.customer_name}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      order.dining_mode === 'takeaway'
                        ? 'bg-red-100 text-red-800 border border-red-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {order.dining_mode === 'takeaway' ? 'Takeaway' : 'Dine-in'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {timeAgo(order.created_at)} ({formatClockTime(order.created_at)}) • {paymentMethodLabel(order.payment_method)}
                  {order.customer_phone ? ` • ${order.customer_phone}` : ''}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className={`${isNew ? 'text-xl' : 'text-lg'} font-black text-slate-900`}>{formatRupees(order.total)}</p>
                <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold border ${payBadge.cls}`}>
                  {payBadge.text}
                </span>
              </div>
            </div>

            <div className={`${isNew ? 'bg-white border-red-200' : 'bg-slate-50 border-slate-200/80'} rounded-xl border p-3 space-y-1.5`}>
              {(order.items || []).map((it, idx) => (
                <div key={`${order.id}-${idx}`} className={`flex justify-between ${isNew ? 'text-base' : 'text-sm'}`}>
                  <span className="font-bold text-slate-900">
                    {it.qty} × {it.name}
                  </span>
                  <span className="text-slate-600 font-semibold">{formatRupees(it.unitPrice * it.qty)}</span>
                </div>
              ))}
            </div>

            {isReadyAwaitingCash && (
              <div className="p-2.5 rounded-xl bg-amber-100/70 border border-amber-300 text-amber-950 text-xs font-semibold flex items-center gap-2">
                <Banknote className="w-4 h-4 text-amber-800 shrink-0" />
                <span>Order is ready. Collect {formatRupees(order.total)} cash and tap &quot;Mark cash received&quot; to move it to Completed.</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {isNew && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => performOrderAction(order.id, 'accept')}
                  className="min-h-[48px] px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-extrabold text-sm sm:text-base shadow-sm flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Accept order</span>
                </button>
              )}
              {isAccepted && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => performOrderAction(order.id, 'mark_ready')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark ready</span>
                </button>
              )}
              {showCashBtn && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => performOrderAction(order.id, 'mark_cash_received')}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl ${
                    isReadyAwaitingCash
                      ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
                      : 'bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950'
                  } disabled:opacity-60 font-bold text-sm flex items-center gap-1.5`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Mark cash received</span>
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
