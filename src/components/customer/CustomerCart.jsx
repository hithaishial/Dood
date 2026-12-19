'use client';

import { ArrowLeft, Banknote, CheckCircle, CreditCard, Minus, Plus, ShoppingBag, Smartphone } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatPackagingBreakdown, formatRupees, getCanteenStatus } from '@/lib/client/format';

export default function CustomerCart({ onBackToMenu, onOrderPlaced }) {
  const {
    diningMode,
    setDiningMode,
    paymentMethod,
    setPaymentMethod,
    setCartQty,
    removeFromCart,
    computeCartTotals,
    placeOrder,
    submitting,
    orderError,
    settings
  } = useApp();

  const cartInfo = computeCartTotals();
  const cStatus = getCanteenStatus(settings);

  if (cartInfo.lineItems.length === 0) {
    return (
      <section className="max-w-xl mx-auto py-14 px-4 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7 text-zinc-500" />
        </div>
        <h2 className="text-lg font-extrabold text-white">Your cart is empty</h2>
        <p className="text-xs sm:text-sm text-zinc-400">Add fresh dishes from the menu to start your order.</p>
        <button
          type="button"
          onClick={onBackToMenu}
          className="mt-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold"
        >
          Browse menu
        </button>
      </section>
    );
  }

  return (
    <section className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-zinc-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to menu</span>
        </button>
        <h2 className="text-base sm:text-lg font-extrabold text-white">Your Cart</h2>
      </div>

      {/* Single ORDER TYPE selector on Cart (header toggle is hidden on Cart) */}
      <div className="rounded-2xl bg-[#15151a] border border-zinc-800 p-4 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Order type</p>
        <div className="grid grid-cols-2 gap-2 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setDiningMode('dine_in')}
            className={`min-h-[42px] py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
              diningMode === 'dine_in' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Dine-in
          </button>
          <button
            type="button"
            onClick={() => setDiningMode('takeaway')}
            className={`min-h-[42px] py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
              diningMode === 'takeaway' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Takeaway
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {cartInfo.lineItems.map((li) => (
          <div
            key={li.id}
            className="rounded-2xl bg-[#15151a] border border-zinc-800 p-3.5 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white truncate">{li.name}</p>
              <p className="text-xs text-zinc-400 mt-0.5">
                {formatRupees(li.price)} each • {formatRupees(li.lineSub)}
              </p>
              {diningMode === 'takeaway' && li.packaging_charge > 0 && (
                <p className="text-xs text-amber-300 mt-0.5">
                  Packaging: {formatRupees(li.packaging_charge)} × {li.qty} = {formatRupees(li.linePkg)}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setCartQty(li.id, -1)}
                className="w-9 h-9 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center"
                aria-label={`Decrease ${li.name}`}
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center text-sm font-bold text-white">{li.qty}</span>
              <button
                type="button"
                onClick={() => setCartQty(li.id, 1)}
                className="w-9 h-9 rounded-lg bg-red-600 hover:bg-red-500 text-white flex items-center justify-center"
                aria-label={`Increase ${li.name}`}
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => removeFromCart(li.id)}
                className="ml-1 text-xs text-zinc-400 hover:text-red-400 px-2 py-2 font-semibold"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Payment method & bill breakdown (NO "ORDERING AS" card here) */}
      <div className="rounded-2xl bg-[#15151a] border border-zinc-800 p-4 space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
            Payment method
          </label>
          <div className="space-y-2">
            {[
              { id: 'upi_sim', title: 'UPI', desc: 'Instant payment at checkout', Icon: Smartphone },
              { id: 'card_sim', title: 'Credit / Debit Card', desc: 'Pay online at checkout', Icon: CreditCard },
              {
                id: 'cash_at_takeaway',
                title: 'Cash at takeaway (CAT)',
                desc: 'Pay cash at counter (unpaid until owner marks received)',
                Icon: Banknote
              }
            ].map(({ id, title, desc, Icon }) => {
              const active = paymentMethod === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaymentMethod(id)}
                  className={`w-full min-h-[52px] text-left p-3.5 rounded-xl border transition flex items-start gap-2.5 ${
                    active ? 'bg-red-600/15 border-red-500 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-red-400' : 'text-zinc-400'}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{title}</p>
                    <p className="text-xs text-zinc-400 mt-0.5">{desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-black/70 border border-zinc-800 space-y-2 text-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Bill breakdown</p>
          <div className="flex justify-between text-zinc-200">
            <span>Item subtotal</span>
            <span className="font-semibold">{formatRupees(cartInfo.subtotal)}</span>
          </div>
          {diningMode === 'takeaway' && cartInfo.packagingTotal > 0 && (
            <div className="flex justify-between items-start text-amber-300">
              <div>
                <span>Takeaway packaging</span>
                <p className="text-xs text-amber-200/80">{formatPackagingBreakdown(cartInfo.lineItems)}</p>
              </div>
              <span className="font-semibold">{formatRupees(cartInfo.packagingTotal)}</span>
            </div>
          )}
          <div className="flex justify-between items-start text-zinc-200">
            <div>
              <span>Platform fee</span>
              <p className="text-xs text-zinc-400">Supports the ordering service</p>
            </div>
            <span className="font-semibold">{formatRupees(cartInfo.platformFee)}</span>
          </div>
          <div className="pt-2.5 mt-1.5 border-t border-zinc-800 flex justify-between text-base font-black text-white">
            <span>Total</span>
            <span>{formatRupees(cartInfo.total)}</span>
          </div>
        </div>

        {orderError && (
          <div className="p-3 rounded-xl bg-red-950/80 border border-red-700 text-red-200 text-xs flex items-center justify-between gap-2">
            <span>{orderError}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting || cStatus !== 'open'}
          onClick={async () => {
            const placed = await placeOrder();
            if (placed && onOrderPlaced) onOrderPlaced();
          }}
          className="w-full min-h-[52px] py-3.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 disabled:bg-zinc-700 disabled:text-zinc-400 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg"
        >
          <CheckCircle className="w-5 h-5" />
          <span>
            {submitting
              ? 'Placing order...'
              : cStatus === 'closed'
                ? 'Canteen is closed'
                : cStatus === 'paused'
                  ? 'Canteen is paused'
                  : `Place order • ${formatRupees(cartInfo.total)}`}
          </span>
        </button>
      </div>
    </section>
  );
}
