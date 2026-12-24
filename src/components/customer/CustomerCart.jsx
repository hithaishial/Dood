'use client';

import { ArrowLeft, Banknote, CheckCircle, Minus, Plus, ShoppingBag, Smartphone } from 'lucide-react';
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
        <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7 text-slate-400" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">Your cart is empty</h2>
        <p className="text-xs sm:text-sm text-slate-500">Add fresh dishes from the menu to start your order.</p>
        <button
          type="button"
          onClick={onBackToMenu}
          className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition"
        >
          Browse Menu
        </button>
      </section>
    );
  }

  const handleCheckout = async () => {
    const placed = await placeOrder();
    if (placed && onOrderPlaced) onOrderPlaced(placed);
  };

  return (
    <section className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-black text-slate-900">Your Cart</h2>
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Add more items
        </button>
      </div>

      {/* Single ORDER TYPE selector (no ORDERING AS card in cart) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-sm">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">ORDER TYPE</p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setDiningMode('dine_in')}
            className={`py-2.5 px-3 rounded-xl border-2 text-xs font-extrabold transition ${
              diningMode === 'dine_in'
                ? 'border-red-600 bg-red-50 text-red-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Dine-in (₹0 pkg)
          </button>
          <button
            type="button"
            onClick={() => setDiningMode('takeaway')}
            className={`py-2.5 px-3 rounded-xl border-2 text-xs font-extrabold transition ${
              diningMode === 'takeaway'
                ? 'border-red-600 bg-red-50 text-red-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Takeaway (+₹5/item)
          </button>
        </div>
      </div>

      {/* Cart Items */}
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm overflow-hidden">
        {cartInfo.lineItems.map((li) => (
          <div key={li.id} className="p-3.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={li.image_url || '/images/samosa-plate.jpg'}
                alt={li.name}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{li.name}</p>
                <p className="text-[11px] text-slate-500">
                  {formatRupees(li.price)} each
                  {diningMode === 'takeaway' && Number(li.packaging_charge || 0) > 0
                    ? ` • +${formatRupees(li.packaging_charge)} pkg`
                    : ''}
                </p>
                {!li.is_available && (
                  <button
                    type="button"
                    onClick={() => removeFromCart(li.id)}
                    className="text-[11px] font-bold text-red-600 hover:underline mt-0.5"
                  >
                    Unavailable — Remove
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5 border border-red-200 bg-red-50 text-red-700 rounded-xl px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setCartQty(li.id, -1)}
                  aria-label={`Decrease quantity of ${li.name}`}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-red-100"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-black min-w-[14px] text-center tabular-nums">{li.qty}</span>
                <button
                  type="button"
                  onClick={() => setCartQty(li.id, 1)}
                  aria-label={`Increase quantity of ${li.name}`}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-red-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-sm font-extrabold text-slate-900 w-12 text-right tabular-nums">
                {formatRupees(li.lineSub)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Payment Method (UPI + CAT only) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-sm">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Payment Method</p>
        <div className="space-y-2">
          {[
            { id: 'upi_sim', title: 'UPI', desc: 'Fast payment at checkout', Icon: Smartphone },
            {
              id: 'cash_at_takeaway',
              title: 'Cash at takeaway (CAT)',
              desc: 'Pay cash at the counter when collecting',
              Icon: Banknote
            }
          ].map(({ id, title, desc, Icon }) => {
            const active = paymentMethod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPaymentMethod(id)}
                className={`w-full p-3 rounded-xl border-2 text-left flex items-center justify-between gap-3 transition ${
                  active ? 'border-red-600 bg-red-50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900">{title}</p>
                    <p className="text-[11px] text-slate-500">{desc}</p>
                  </div>
                </div>
                <span
                  className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                    active ? 'border-red-600 bg-red-600' : 'border-slate-300'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Bill Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs sm:text-sm shadow-sm tabular-nums">
        <div className="flex justify-between text-slate-600">
          <span>Item subtotal</span>
          <span className="font-semibold text-slate-900">{formatRupees(cartInfo.subtotal)}</span>
        </div>
        {diningMode === 'takeaway' && (
          <div className="flex justify-between text-slate-600">
            <span className="pr-2">
              Takeaway packaging{' '}
              {cartInfo.lineItems.length > 0 && (
                <span className="text-[11px] text-slate-400">({formatPackagingBreakdown(cartInfo.lineItems)})</span>
              )}
            </span>
            <span className="font-semibold text-slate-900 shrink-0">{formatRupees(cartInfo.packagingTotal)}</span>
          </div>
        )}
        <div className="flex justify-between text-slate-600">
          <span>Platform fee</span>
          <span className="font-semibold text-slate-900">{formatRupees(cartInfo.platformFee)}</span>
        </div>
        <div className="pt-2.5 mt-1 border-t border-dashed border-slate-300 flex justify-between text-base font-black text-slate-900">
          <span>To pay</span>
          <span className="text-red-600">{formatRupees(cartInfo.total)}</span>
        </div>
      </div>

      {orderError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {orderError}
        </div>
      )}

      <button
        type="button"
        disabled={submitting || cStatus !== 'open'}
        onClick={handleCheckout}
        className="w-full py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition"
      >
        <CheckCircle className="w-4 h-4" />
        {submitting ? 'Placing order...' : `Place Order • ${formatRupees(cartInfo.total)}`}
      </button>
    </section>
  );
}
