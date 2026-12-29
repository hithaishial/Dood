'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  DoorClosed,
  LogOut,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX
} from 'lucide-react';
import DoodLogo from '@/components/DoodLogo';
import { useApp } from '@/context/AppContext';
import { formatClockTime, formatRupees, getCanteenStatus, isToday, timeAgo } from '@/lib/client/format';
import OwnerLoginScreen from './OwnerLoginScreen';
import OwnerMenuTab from './OwnerMenuTab';
import OwnerOrdersTab from './OwnerOrdersTab';
import OwnerReportsTab from './OwnerReportsTab';

export default function OwnerApp() {
  const {
    ownerAuthenticated,
    settings,
    menu,
    orders,
    loading,
    submitting,
    ownerSoundEnabled,
    setOwnerSoundEnabled,
    loadState,
    setCanteenStatus,
    performOrderAction,
    resetData,
    ownerSignOut
  } = useApp();

  const [tab, setTab] = useState('orders'); // 'orders' | 'completed' | 'menu' | 'reports'

  useEffect(() => {
    if (!ownerAuthenticated) return;
    const id = setInterval(() => {
      if (!submitting) loadState(true);
    }, 4000);
    return () => clearInterval(id);
  }, [ownerAuthenticated, submitting, loadState]);

  if (loading && !ownerAuthenticated) {
    return (
      <div className="flex-1 min-h-screen bg-slate-50 flex items-center justify-center" aria-busy="true">
        <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-red-600 animate-spin" />
      </div>
    );
  }

  if (!ownerAuthenticated) {
    return <OwnerLoginScreen />;
  }

  const isUnpaidCash = (o) => o.payment_method === 'cash_at_takeaway' && o.payment_status === 'unpaid_cash';
  const newOrders = orders.filter((o) => o.status === 'new');
  const acceptedOrders = orders.filter((o) => o.status === 'confirmed' || o.status === 'preparing');
  const readyUnpaidOrders = orders.filter((o) => o.status === 'ready' && isUnpaidCash(o));
  // Exact requested order sequence: 1. New Orders -> 2. Ready CAT awaiting cash -> 3. Preparing awaiting Mark Ready
  const activeOrders = [...newOrders, ...readyUnpaidOrders, ...acceptedOrders];
  const completedOrders = orders.filter((o) => o.status === 'ready' && !isUnpaidCash(o));
  const unseenCancellations = orders.filter((o) => o.status === 'cancelled' && !o.cancellation_seen_by_owner);

  const todaysValidOrders = orders.filter((o) => !['declined', 'cancelled'].includes(o.status) && isToday(o.created_at));
  const todaySales = todaysValidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

  const cStatus = getCanteenStatus(settings);
  const isOpen = cStatus === 'open';
  const isPaused = cStatus === 'paused';
  const isClosed = cStatus === 'closed';

  return (
    <div className="flex-1 bg-slate-50 text-slate-900 pb-14">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <DoodLogo className="w-9 h-9 shadow-sm" />
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate leading-tight">
              D<span className="text-red-600">oo</span>d Owner
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setOwnerSoundEnabled((v) => !v)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${
                ownerSoundEnabled
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              {ownerSoundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{ownerSoundEnabled ? 'Sound On' : 'Sound Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => loadState(false)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={resetData}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={ownerSignOut}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-3.5 space-y-3.5">
        {/* Today's sales + Open / Pause / Close controls */}
        <section
          className={`bg-white rounded-2xl border ${
            isOpen ? 'border-slate-200' : isClosed ? 'border-red-300 bg-red-50/40' : 'border-amber-400 bg-amber-50/40'
          } px-4 py-3 flex flex-wrap items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Today&apos;s Revenue</p>
              <p className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                {formatRupees(todaySales)}{' '}
                <span className="text-xs font-semibold text-slate-500">
                  ({todaysValidOrders.length} {todaysValidOrders.length === 1 ? 'order' : 'orders'})
                </span>
              </p>
            </div>
            <span className="hidden sm:inline-block h-7 w-px bg-slate-200" />
            <div className="min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  isOpen
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : isClosed
                      ? 'bg-red-100 text-red-900 border border-red-300'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOpen ? 'bg-emerald-500' : isClosed ? 'bg-red-600' : 'bg-amber-500'
                  }`}
                />
                {isOpen ? 'Open for orders' : isClosed ? 'Canteen closed' : 'Orders paused'}
              </span>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {isOpen
                  ? 'Customers can place new orders.'
                  : isClosed
                    ? 'Canteen is closed. Customers cannot place orders.'
                    : 'New orders are paused temporarily.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isOpen && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setCanteenStatus('paused')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300"
                >
                  <PauseCircle className="w-4 h-4" />
                  <span>Pause orders</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setCanteenStatus('closed')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white"
                >
                  <DoorClosed className="w-4 h-4" />
                  <span>Close canteen</span>
                </button>
              </>
            )}
            {isPaused && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setCanteenStatus('open')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Reopen canteen</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setCanteenStatus('closed')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white"
                >
                  <DoorClosed className="w-4 h-4" />
                  <span>Close canteen</span>
                </button>
              </>
            )}
            {isClosed && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setCanteenStatus('open')}
                className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Reopen canteen</span>
              </button>
            )}
          </div>
        </section>

        {unseenCancellations.length > 0 && (
          <section className="rounded-2xl bg-red-50 border-2 border-red-200 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-red-800 font-extrabold text-xs sm:text-sm">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Customer cancelled</span>
            </div>
            {unseenCancellations.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-xl border border-red-200 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div>
                  <span>
                    <strong>{c.order_number}</strong> ({c.customer_name}) — {(c.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </span>
                  {c.cancelled_at && (
                    <p className="text-[11px] text-red-700 font-semibold mt-0.5">
                      Cancelled {timeAgo(c.cancelled_at)} ({formatClockTime(c.cancelled_at)})
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => performOrderAction(c.id, 'dismiss_cancellation')}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                >
                  Dismiss
                </button>
              </div>
            ))}
          </section>
        )}

        <nav className="grid grid-cols-4 gap-1 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          {[
            { id: 'orders', label: 'Orders', count: activeOrders.length, highlight: newOrders.length > 0, Icon: Bell },
            { id: 'completed', label: 'Done', count: completedOrders.length, highlight: false, Icon: CheckCircle2 },
            { id: 'menu', label: 'Menu', count: menu.length, highlight: false, Icon: ClipboardList },
            { id: 'reports', label: 'Reports', count: orders.length, highlight: false, Icon: BarChart3 }
          ].map(({ id, label, count, highlight, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                  active ? 'bg-red-600 text-white shadow' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    active ? 'bg-white text-red-700' : highlight ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Loading canteen dashboard...
          </div>
        ) : tab === 'menu' ? (
          <OwnerMenuTab />
        ) : tab === 'reports' ? (
          <OwnerReportsTab orders={orders} />
        ) : (
          <OwnerOrdersTab orders={tab === 'orders' ? activeOrders : completedOrders} currentTab={tab} />
        )}
      </main>
    </div>
  );
}
