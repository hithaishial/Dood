'use client';

import { useEffect, useState } from 'react';
import {
  ChevronRight,
  Clock,
  DoorClosed,
  PauseCircle,
  ShoppingCart,
  UserCheck,
  Utensils,
  WifiOff
} from 'lucide-react';
import DoodLogo from '@/components/DoodLogo';
import { useApp } from '@/context/AppContext';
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
    loadState,
    submitting
  } = useApp();

  const [tab, setTab] = useState('menu'); // 'menu' | 'cart' | 'orders'
  const [profileOpen, setProfileOpen] = useState(false);

  // Poll every 4s only while signed in and not on cart so typing/checkout is never disturbed
  useEffect(() => {
    if (!customer || tab === 'cart' || profileOpen) return;
    const id = setInterval(() => {
      if (!submitting) loadState(true);
    }, 4000);
    return () => clearInterval(id);
  }, [customer, tab, profileOpen, submitting, loadState]);

  if (!customer) {
    return <CustomerAuthScreen />;
  }

  const cartInfo = computeCartTotals();
  const cStatus = getCanteenStatus(settings);
  const trackedOrders = orders.filter((o) => myOrderIds.includes(o.id) || o.customer_id === customer.id);
  const activeOrderCount = trackedOrders.filter((o) => ['new', 'confirmed', 'preparing', 'ready'].includes(o.status)).length;
  const showFloatingCartBar = tab === 'menu' && cartInfo.totalQty > 0;

  return (
    <div className={`flex-1 bg-[#0b0b0d] text-zinc-100 overflow-x-hidden ${showFloatingCartBar ? 'pb-44 md:pb-28' : 'pb-28 md:pb-16'}`}>
      <header className="sticky top-0 z-30 bg-[#0b0b0d]/95 backdrop-blur border-b border-zinc-800/80">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 md:py-0 md:h-14 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <DoodLogo className="w-9 h-9 shadow-sm" />
              <div className="leading-none">
                <h1 className="text-xl sm:text-[22px] font-extrabold tracking-tight text-white whitespace-nowrap leading-none">
                  D<span className="text-red-500">oo</span>d
                </h1>
                <p className="text-[10px] text-zinc-400 font-medium whitespace-nowrap leading-tight hidden sm:block">
                  Food, minus the queue.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  cStatus === 'open'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : cStatus === 'closed'
                      ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    cStatus === 'open' ? 'bg-emerald-400' : cStatus === 'closed' ? 'bg-red-400' : 'bg-amber-400'
                  }`}
                />
                {cStatus === 'open' ? 'Open' : cStatus === 'closed' ? 'Closed' : 'Paused'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="md:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-bold transition max-w-[130px] shrink-0"
            >
              <UserCheck className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className="truncate">{customer.name.split(' ')[0]}</span>
            </button>
          </div>

          {/* Mobile Dining selector (hidden on Cart so only Cart's ORDER TYPE selector appears) */}
          {tab !== 'cart' && (
            <div className="grid grid-cols-2 md:hidden gap-1 rounded-xl bg-zinc-900 p-1 border border-zinc-800">
              <button
                type="button"
                onClick={() => setDiningMode('dine_in')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  diningMode === 'dine_in' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Dine-in
              </button>
              <button
                type="button"
                onClick={() => setDiningMode('takeaway')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  diningMode === 'takeaway' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Takeaway
              </button>
            </div>
          )}

          {/* Desktop controls */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {tab !== 'cart' && (
              <div className="inline-flex rounded-xl bg-zinc-900 p-0.5 border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setDiningMode('dine_in')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    diningMode === 'dine_in' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Dine-in
                </button>
                <button
                  type="button"
                  onClick={() => setDiningMode('takeaway')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    diningMode === 'takeaway' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Takeaway
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-bold"
            >
              <UserCheck className="w-3.5 h-3.5 text-red-400" />
              <span>{customer.name.split(' ')[0]}</span>
            </button>

            <nav className="inline-flex items-center gap-1 bg-zinc-900 p-0.5 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => setTab('menu')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  tab === 'menu' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Menu
              </button>
              <button
                type="button"
                onClick={() => setTab('cart')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  tab === 'cart' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>Cart</span>
                {cartInfo.totalQty > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black">
                    {cartInfo.totalQty}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setTab('orders')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  tab === 'orders' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>Orders</span>
                {activeOrderCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                    {activeOrderCount}
                  </span>
                )}
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-5">
        {errorBanner && (
          <div className="mb-3.5 p-3 rounded-xl bg-red-950/70 border border-red-800 text-red-200 text-xs sm:text-sm flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span className="truncate">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => loadState(false)}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {cStatus === 'paused' && (
          <div className="mb-3.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-200 flex items-start gap-2.5">
            <PauseCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-amber-100">New orders are temporarily paused</p>
              <p className="text-amber-200/80 mt-0.5">You can still browse the menu and track your active orders.</p>
            </div>
          </div>
        )}

        {cStatus === 'closed' && (
          <div className="mb-3.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/40 text-red-200 flex items-start gap-2.5">
            <DoorClosed className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-red-100">The canteen is currently closed</p>
              <p className="text-red-200/80 mt-0.5">New orders cannot be placed until the canteen reopens.</p>
            </div>
          </div>
        )}

        {tab === 'menu' && <CustomerMenu />}
        {tab === 'cart' && (
          <CustomerCart
            onBackToMenu={() => {
              setTab('menu');
              window.scrollTo(0, 0);
            }}
            onOrderPlaced={() => {
              setTab('orders');
              window.scrollTo(0, 0);
            }}
          />
        )}
        {tab === 'orders' && <CustomerOrders />}
      </main>

      {showFloatingCartBar && (
        <div className="fixed bottom-16 md:bottom-5 left-3 right-3 md:left-auto md:right-6 md:w-80 z-30">
          <button
            type="button"
            onClick={() => {
              setTab('cart');
              window.scrollTo(0, 0);
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white shadow-2xl flex items-center justify-between gap-2 font-extrabold text-sm"
          >
            <span>
              {cartInfo.totalQty} {cartInfo.totalQty === 1 ? 'item' : 'items'} • {formatRupees(cartInfo.total)}
            </span>
            <span className="inline-flex items-center gap-1">
              View Cart <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0b0b0d]/95 backdrop-blur border-t border-zinc-800 grid grid-cols-3">
        {[
          { id: 'menu', label: 'Menu', Icon: Utensils, badge: 0 },
          { id: 'cart', label: 'Cart', Icon: ShoppingCart, badge: cartInfo.totalQty },
          { id: 'orders', label: 'Orders', Icon: Clock, badge: activeOrderCount }
        ].map(({ id, label, Icon, badge }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                window.scrollTo(0, 0);
              }}
              className={`py-2.5 flex flex-col items-center gap-0.5 text-[11px] font-bold relative ${
                active ? 'text-red-500' : 'text-zinc-400'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[9px] font-black">
                    {badge}
                  </span>
                )}
              </div>
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {profileOpen && <CustomerProfileModal onClose={() => setProfileOpen(false)} />}
    </div>
  );
}
