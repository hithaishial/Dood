'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '@/lib/client/api';
import { LOCAL_CART_KEY, LOCAL_ORDERS_KEY, PLATFORM_FEE, SESSION_TAB_KEY, TAKEAWAY_PACKAGING_FEE } from '@/lib/client/constants';
import { generateClientRequestId, getCanteenStatus } from '@/lib/client/format';

const AppContext = createContext(null);

function loadSavedOrderIds() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrderIds(ids) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(ids));
  } catch {}
}

function loadSavedCartState() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_CART_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const cleanCart = {};
    if (parsed.cart && typeof parsed.cart === 'object') {
      for (const [k, v] of Object.entries(parsed.cart)) {
        const qty = Number(v);
        if (Number.isFinite(qty) && qty > 0) cleanCart[k] = Math.min(25, Math.floor(qty));
      }
    }
    return {
      cart: cleanCart,
      diningMode: parsed.diningMode === 'takeaway' ? 'takeaway' : 'dine_in',
      paymentMethod: parsed.paymentMethod === 'cash_at_takeaway' ? 'cash_at_takeaway' : 'upi_sim'
    };
  } catch {
    return null;
  }
}

function saveCartState(state) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(state));
  } catch {}
}

function playNewOrderChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.setValueAtTime(988, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {}
}

export function AppProvider({ children }) {
  const [settings, setSettings] = useState({
    canteen_name: 'Dood',
    accepting_orders: true,
    canteen_status: 'open',
    platform_fee: PLATFORM_FEE
  });
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [ownerAuthenticated, setOwnerAuthenticated] = useState(false);
  const [googleAuthConfigured, setGoogleAuthConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  // Customer UI state shared across tabs
  const [diningMode, setDiningMode] = useState('dine_in');
  const [paymentMethod, setPaymentMethod] = useState('upi_sim');
  const [cart, setCart] = useState({});
  const [myOrderIds, setMyOrderIds] = useState([]);
  const [justPlacedOrderId, setJustPlacedOrderId] = useState(null);
  const [orderError, setOrderError] = useState('');
  const pendingReqIdRef = useRef(null);
  const cartHydratedRef = useRef(false);

  // Owner alert sound
  const [ownerSoundEnabled, setOwnerSoundEnabled] = useState(false);
  const seenNewOrderIdsRef = useRef(new Set());
  const ownerOrdersInitRef = useRef(false);

  // Toasts
  const [toasts, setToasts] = useState([]);

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadState = useCallback(async (silent = false) => {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname || '/';
    // Admin dashboard fetches exclusively via /api/admin/auth and /api/admin/overview
    if (path.startsWith('/admin')) {
      if (!silent) setLoading(false);
      return;
    }

    const isOwnerRoute = path.startsWith('/owner');
    if (!silent) setLoading(true);
    try {
      const endpoint = isOwnerRoute ? '/api/owner/state' : '/api/customer/state';
      const data = await apiRequest(endpoint, { method: 'GET' });
      const nextOrders = data.orders || [];
      setSettings(data.settings || { canteen_name: 'Dood', accepting_orders: true, canteen_status: 'open', platform_fee: PLATFORM_FEE });
      setMenu(data.menu || []);
      setOrders(nextOrders);
      if (isOwnerRoute) {
        setOwnerAuthenticated(true);
        setCustomer(null);
      } else {
        setCustomer(data.customer || null);
        setOwnerAuthenticated(false);
        setGoogleAuthConfigured(data.googleAuthConfigured !== false);
      }
      setErrorBanner('');

      // Owner new-order chime
      const currentNewIds = nextOrders.filter((o) => o.status === 'new').map((o) => o.id);
      if (!ownerOrdersInitRef.current) {
        currentNewIds.forEach((id) => seenNewOrderIdsRef.current.add(id));
        ownerOrdersInitRef.current = true;
      } else {
        const hasBrandNew = currentNewIds.some((id) => !seenNewOrderIdsRef.current.has(id));
        currentNewIds.forEach((id) => seenNewOrderIdsRef.current.add(id));
        if (hasBrandNew && ownerSoundEnabled) {
          playNewOrderChime();
        }
      }
    } catch (err) {
      if (isOwnerRoute && err.status === 401) {
        setOwnerAuthenticated(false);
        setOrders([]);
        setMenu([]);
        setErrorBanner('');
      } else if (!silent) {
        setErrorBanner(err.message || 'Could not load canteen data.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [ownerSoundEnabled]);

  useEffect(() => {
    setMyOrderIds(loadSavedOrderIds());
    const saved = loadSavedCartState();
    if (saved) {
      setCart(saved.cart);
      setDiningMode(saved.diningMode);
      setPaymentMethod(saved.paymentMethod);
    }
    cartHydratedRef.current = true;
    loadState(false);

    if (typeof window !== 'undefined') {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
        setIsInstalled(true);
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
      const onBeforeInstall = (e) => {
        e.preventDefault();
        setInstallPrompt(e);
      };
      const onInstalled = () => {
        setIsInstalled(true);
        setInstallPrompt(null);
      };
      window.addEventListener('beforeinstallprompt', onBeforeInstall);
      window.addEventListener('appinstalled', onInstalled);
      return () => {
        window.removeEventListener('beforeinstallprompt', onBeforeInstall);
        window.removeEventListener('appinstalled', onInstalled);
      };
    }
  }, [loadState]);

  // Persist cart, dining mode, and payment method across page reloads
  useEffect(() => {
    if (!cartHydratedRef.current) return;
    saveCartState({ cart, diningMode, paymentMethod });
  }, [cart, diningMode, paymentMethod]);

  const handleInstallApp = useCallback(async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const res = await installPrompt.userChoice.catch(() => null);
      if (res && res.outcome === 'accepted') setIsInstalled(true);
      setInstallPrompt(null);
    } else {
      showToast('On mobile, open browser menu and tap "Add to Home Screen".', 'info');
    }
  }, [installPrompt, showToast]);

  const setCartQty = useCallback((itemId, delta) => {
    pendingReqIdRef.current = null;
    setOrderError('');
    setCart((prev) => {
      const next = (prev[itemId] || 0) + delta;
      const copy = { ...prev };
      if (next <= 0) delete copy[itemId];
      else copy[itemId] = Math.min(25, next);
      return copy;
    });
  }, []);

  const removeFromCart = useCallback((itemId) => {
    pendingReqIdRef.current = null;
    setOrderError('');
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
  }, []);

  const computeCartTotals = useCallback(() => {
    const menuById = new Map(menu.map((m) => [m.id, m]));
    const lineItems = [];
    let subtotal = 0;
    let packagingTotal = 0;
    let totalQty = 0;

    for (const [itemId, qty] of Object.entries(cart)) {
      const item = menuById.get(itemId);
      if (!item || qty <= 0) continue;
      const lineSub = Number(item.price) * qty;
      const pkgCharge = TAKEAWAY_PACKAGING_FEE;
      const linePkg = diningMode === 'takeaway' ? pkgCharge * qty : 0;
      subtotal += lineSub;
      packagingTotal += linePkg;
      totalQty += qty;
      lineItems.push({ ...item, qty, lineSub, linePkg });
    }

    const platformFee = lineItems.length > 0 ? PLATFORM_FEE : 0;
    return {
      lineItems,
      totalQty,
      subtotal,
      packagingTotal,
      platformFee,
      total: subtotal + packagingTotal + platformFee
    };
  }, [cart, menu, diningMode]);

  const placeOrder = useCallback(async () => {
    if (submitting) return null;
    const cStatus = getCanteenStatus(settings);
    if (cStatus !== 'open') {
      showToast(cStatus === 'closed' ? 'The canteen is currently closed.' : 'New orders are currently paused.', 'error');
      return null;
    }
    const { lineItems } = computeCartTotals();
    if (!lineItems.length) {
      showToast('Your cart is empty.', 'error');
      return null;
    }
    if (!pendingReqIdRef.current) {
      pendingReqIdRef.current = generateClientRequestId();
    }
    setOrderError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/customer/orders', {
        method: 'POST',
        body: JSON.stringify({
          diningMode,
          paymentMethod,
          items: lineItems.map((li) => ({ itemId: li.id, qty: li.qty })),
          clientRequestId: pendingReqIdRef.current
        })
      });
      const placed = res.order;
      const nextIds = Array.from(new Set([placed.id, ...myOrderIds]));
      setMyOrderIds(nextIds);
      saveOrderIds(nextIds);
      setCart({});
      setJustPlacedOrderId(placed.id);
      pendingReqIdRef.current = null;
      showToast(`Order ${placed.order_number} placed!`, 'success');
      await loadState(true);
      return placed;
    } catch (err) {
      setOrderError(err.message || 'Could not place order.');
      showToast(err.message || 'Could not place order.', 'error');
      return null;
    } finally {
      setSubmitting(false);
    }
  }, [submitting, settings, computeCartTotals, diningMode, paymentMethod, myOrderIds, showToast, loadState]);

  const performOrderAction = useCallback(async (orderId, action, items) => {
    if (submitting) return false;
    setSubmitting(true);
    try {
      await apiRequest(action === 'cancel' || action === 'edit_items' ? '/api/customer/orders' : '/api/owner/orders', {
        method: 'PATCH',
        body: JSON.stringify({ orderId, action, ...(items ? { items } : {}) })
      });
      await loadState(true);
      const messages = {
        cancel: 'Order cancelled.',
        edit_items: 'Order updated.',
        accept: 'Order accepted.',
        mark_ready: 'Order marked ready.',
        mark_cash_received: 'Cash marked as received.',
        dismiss_cancellation: 'Cancellation notice dismissed.'
      };
      showToast(messages[action] || 'Order updated.', action === 'cancel' ? 'info' : 'success');
      return true;
    } catch (err) {
      if (err.status === 401) setOwnerAuthenticated(false);
      showToast(err.message || 'Could not update order.', 'error');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, [submitting, loadState, showToast]);

  const setCanteenStatus = useCallback(async (nextStatus) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/owner/settings', {
        method: 'PATCH',
        body: JSON.stringify({ accepting_orders: nextStatus === 'open', canteen_status: nextStatus })
      });
      setSettings({ ...res.settings, canteen_status: nextStatus });
      showToast(
        nextStatus === 'open' ? 'Canteen reopened for orders!' : nextStatus === 'closed' ? 'Canteen marked as closed.' : 'New orders paused temporarily.',
        nextStatus === 'open' ? 'success' : 'info'
      );
    } catch (err) {
      if (err.status === 401) setOwnerAuthenticated(false);
      showToast(err.message || 'Could not update canteen status.', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [submitting, showToast]);

  const setItemAvailability = useCallback(async (itemId, isAvailable) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/owner/menu', {
        method: 'PATCH',
        body: JSON.stringify({ id: itemId, is_available: isAvailable })
      });
      await loadState(true);
      showToast(isAvailable ? 'Marked available.' : 'Marked unavailable.', 'success');
    } catch (err) {
      if (err.status === 401) setOwnerAuthenticated(false);
      showToast(err.message || 'Could not update item.', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [submitting, loadState, showToast]);

  const saveMenuItem = useCallback(async (payload, isEdit) => {
    if (submitting) return false;
    setSubmitting(true);
    try {
      await apiRequest('/api/owner/menu', {
        method: isEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      });
      await loadState(true);
      showToast(isEdit ? 'Menu item updated.' : 'Menu item added.', 'success');
      return true;
    } catch (err) {
      if (err.status === 401) setOwnerAuthenticated(false);
      showToast(err.message || 'Could not save menu item.', 'error');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, [submitting, loadState, showToast]);

  const resetData = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/owner/reset-demo', { method: 'POST' });
      await loadState(true);
      showToast('Starter menu and orders restored.', 'success');
    } catch (err) {
      if (err.status === 401) setOwnerAuthenticated(false);
      showToast(err.message || 'Could not reset data.', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [submitting, loadState, showToast]);

  const ownerSignOut = useCallback(async () => {
    try {
      await apiRequest('/api/owner/auth', { method: 'DELETE' });
    } catch {}
    setOwnerAuthenticated(false);
    showToast('Signed out of Owner Dashboard.', 'info');
  }, [showToast]);

  const customerSignOut = useCallback(async () => {
    try {
      await apiRequest('/api/customer/auth', { method: 'DELETE' });
    } catch {}
    setCustomer(null);
    setCart({});
    try {
      localStorage.removeItem(LOCAL_CART_KEY);
      sessionStorage.removeItem(SESSION_TAB_KEY);
    } catch {}
    showToast('Signed out.', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        settings,
        menu,
        orders,
        customer,
        setCustomer,
        ownerAuthenticated,
        setOwnerAuthenticated,
        googleAuthConfigured,
        loading,
        submitting,
        setSubmitting,
        errorBanner,
        diningMode,
        setDiningMode: (mode) => {
          pendingReqIdRef.current = null;
          setOrderError('');
          setDiningMode(mode);
        },
        paymentMethod,
        setPaymentMethod: (method) => {
          pendingReqIdRef.current = null;
          setOrderError('');
          setPaymentMethod(method);
        },
        cart,
        setCartQty,
        removeFromCart,
        computeCartTotals,
        myOrderIds,
        justPlacedOrderId,
        setJustPlacedOrderId,
        orderError,
        ownerSoundEnabled,
        setOwnerSoundEnabled,
        toasts,
        showToast,
        dismissToast,
        isInstalled,
        handleInstallApp,
        loadState,
        placeOrder,
        performOrderAction,
        setCanteenStatus,
        setItemAvailability,
        saveMenuItem,
        resetData,
        ownerSignOut,
        customerSignOut
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
