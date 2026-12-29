'use client';

import { useEffect, useState } from 'react';
import {
  ChevronRight,
  ClipboardList,
  DoorClosed,
  Download,
  PauseCircle,
  ShoppingCart,
  User,
  UtensilsCrossed,
  WifiOff
} from 'lucide-react';
import DoodLogo from '@/components/DoodLogo';
import { useApp } from '@/context/AppContext';
import { SESSION_TAB_KEY } from '@/lib/client/constants';
import { formatRupees, getCanteenStatus } from '@/lib/client/format';
import CustomerAuthScreen from './CustomerAuthScreen';
import CustomerCart from './CustomerCart';
import CustomerMenu from './CustomerMenu';
import CustomerOrders from './CustomerOrders';
import CustomerProfileModal from './CustomerProfileModal';

export default function CustomerApp() {
  const {
    customer,
    settings,
    orders,
    myOrderIds,
    diningMode,
    setDiningMode,
    computeCartTotals,
    errorBanner,
    loading,
    loadState,
    submitting,
    isInstalled,
    handleInstallApp
  } = useApp();

  const [tab, setTabState] = useState('menu'); // 'menu' | 'cart' | 'orders'
  const [profileOpen, setProfileOpen] = useState(false);

  // Restore last active tab on refresh
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_TAB_KEY);
      if (saved === 'menu' || saved === 'cart' || saved === 'orders') {
        setTabState(saved);
      }
    } catch {}
  }, []);

  const setTab = (next) => {
    setTabState(next);
    try {
      sessionStorage.setItem(SESSION_TAB_KEY, next);
    } catch {}
  };

  const needsProfileCompletion = Boolean(
    customer && (customer.profileComplete === false || !customer.name?.trim() || !customer.phone?.trim())
  );

  // Poll every 4s only while signed in and not editing cart/profile
  useEffect(() => {
    if (!customer || tab === 'cart' || profileOpen || needsProfileCompletion) return;
    const id = setInterval(() => {
      if (!submitting) loadState(true);
    }, 4000);
    return () => clearInterval(id);
  }, [customer, tab, profileOpen, needsProfileCompletion, submitting, loadState]);

  if (loading && !customer) {
    return (
      <div className="flex-1 min-h-screen bg-slate-50 flex items-center justify-center" aria-busy="true">
        <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-red-600 animate-spin" />
      </div>
    );
  }

  if (!customer) {
    return <CustomerAuthScreen />;
  }

  const cartInfo = computeCartTotals();
  const cStatus = getCanteenStatus(settings);
  const trackedOrders = orders.filter((o) => myOrderIds.includes(o.id) || o.customer_id === customer.id);
  const isCompleted = (o) =>
    o.status === 'ready' && !(o.payment_method === 'cash_at_takeaway' && o.payment_status === 'unpaid_cash');
  const activeOrdersCount = trackedOrders.filter(
    (o) => !isCompleted(o) && o.status !== 'cancelled' && o.status !== 'declined'
  ).length;

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50 text-slate-900">
      {/* Clean single-row mobile header: Dood logo + name + tagline left | compact Dine-in/Takeaway + icon-only profile right */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setTab('menu')}
            className="flex items-center gap-2 min-w-0 text-left"
          >
            <DoodLogo className="w-9 h-9 shrink-0 rounded-full border border-red-100" />
            <div className="leading-tight min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-lg font-black tracking-tight text-slate-900">Dood</span>
                {cStatus === 'open' && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Open
                  </span>
                )}
                {cStatus === 'paused' && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Paused
                  </span>
                )}
                {cStatus === 'closed' && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    Closed
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 truncate">Food, minus the queue.</p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Dine-in / Takeaway toggle (hidden on Cart so Cart has the only ORDER TYPE selector) */}
            {tab !== 'cart' && (
              <div
                className="inline-flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200 text-[10px] sm:text-[11px] font-bold shrink-0"
                role="group"
                aria-label="Order type"
              >
                <button
                  type="button"
                  onClick={() => setDiningMode('dine_in')}
                  className={`px-2 sm:px-2.5 py-1 rounded-full whitespace-nowrap transition ${
                    diningMode === 'dine_in' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Dine-in
                </button>
                <button
                  type="button"
                  onClick={() => setDiningMode('takeaway')}
                  className={`px-2 sm:px-2.5 py-1 rounded-full whitespace-nowrap transition ${
                    diningMode === 'takeaway' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Takeaway
                </button>
              </div>
            )}

            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallApp}
                aria-label="Install Dood"
                title="Install Dood"
                className="w-9 h-9 rounded-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 flex items-center justify-center shrink-0 transition"
              >
                <Download className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="Profile"
              title="Profile"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 flex items-center justify-center shrink-0 transition"
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 pt-4 pb-28 space-y-4">
        {errorBanner && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        {cStatus === 'paused' && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5 text-xs sm:text-sm">
            <PauseCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="font-semibold">New orders are temporarily paused. Please check back shortly.</p>
          </div>
        )}

        {cStatus === 'closed' && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-2.5 text-xs sm:text-sm">
            <DoorClosed className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <p className="font-semibold">The canteen is currently closed. New orders are turned off.</p>
          </div>
        )}

        {tab === 'menu' && <CustomerMenu onOpenCart={() => setTab('cart')} />}
        {tab === 'cart' && (
          <CustomerCart
            onBackToMenu={() => setTab('menu')}
            onOrderPlaced={() => setTab('orders')}
          />
        )}
        {tab === 'orders' && <CustomerOrders onReorder={() => setTab('cart')} />}
      </main>

      {/* Floating Cart Bar (above bottom nav) */}
      {tab === 'menu' && cartInfo.totalQty > 0 && (
        <div className="fixed bottom-16 left-0 right-0 z-30 px-3 sm:px-4 pointer-events-none">
          <button
            type="button"
            onClick={() => setTab('cart')}
            className="pointer-events-auto max-w-lg w-full mx-auto bg-red-600 hover:bg-red-700 text-white rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between transition"
          >
            <div className="text-left leading-tight">
              <p className="text-[11px] font-semibold text-red-100">
                {cartInfo.totalQty} item{cartInfo.totalQty > 1 ? 's' : ''} in cart
              </p>
              <p className="text-sm font-black">{formatRupees(cartInfo.total)}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold bg-white/15 px-3 py-1.5 rounded-xl">
              View Cart <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* Clean mobile bottom navigation (no links to Owner/Admin) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200">
        <div className="max-w-lg mx-auto grid grid-cols-3 h-14 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setTab('menu')}
            className={`flex flex-col items-center justify-center gap-0.5 transition ${
              tab === 'menu' ? 'text-red-600' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`flex flex-col items-center justify-center gap-0.5 transition ${
              tab === 'orders' ? 'text-red-600' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Orders{activeOrdersCount > 0 ? ` (${activeOrdersCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('cart')}
            className={`flex flex-col items-center justify-center gap-0.5 transition ${
              tab === 'cart' ? 'text-red-600' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Cart{cartInfo.totalQty > 0 ? ` (${cartInfo.totalQty})` : ''}</span>
          </button>
        </div>
      </nav>

      {(profileOpen || needsProfileCompletion) && (
        <CustomerProfileModal
          forceComplete={needsProfileCompletion}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  );
}
