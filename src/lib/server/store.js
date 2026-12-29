// Server-only data store: uses Supabase Postgres REST API when SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY
// are configured (Vercel production), and falls back to .local-demo-data.json during local development.
// Never import this file from a 'use client' component.

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createSeedData } from './seed';

const LOCAL_DATA_PATH = path.join(process.cwd(), '.local-demo-data.json');
export const PLATFORM_FEE = 2;
const TAKEAWAY_PACKAGING_FEE = 5;

function useSupabase() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function sbFetch(endpoint, options = {}) {
  const baseUrl = process.env.SUPABASE_URL.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = {
    apikey: key,
    ...(key.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${key}` }),
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const res = await fetch(`${baseUrl}/rest/v1/${endpoint}`, {
    ...options,
    headers,
    cache: 'no-store'
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = (data && (data.message || data.error_description || data.hint)) || `Supabase error (${res.status})`;
    const err = new Error(msg);
    err.statusCode = res.status;
    throw err;
  }
  return data;
}

function readLocalDb() {
  if (!fs.existsSync(LOCAL_DATA_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(LOCAL_DATA_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(LOCAL_DATA_PATH, 'utf8'));
    if (!Array.isArray(parsed.customers)) parsed.customers = [];
    if (!parsed.settings.canteen_status) {
      parsed.settings.canteen_status = parsed.settings.accepting_orders === false ? 'paused' : 'open';
    }
    return parsed;
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(LOCAL_DATA_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeLocalDb(data) {
  fs.writeFileSync(LOCAL_DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function isCustomerProfileComplete(customer) {
  if (!customer) return false;
  const cleanName = String(customer.name || '').trim();
  const cleanPhone = normalizePhone(customer.phone || '');
  return cleanName.length >= 2 && cleanPhone.length >= 10 && cleanPhone.length <= 15;
}

function sanitizeCustomer(c) {
  if (!c) return null;
  const sanitized = {
    id: c.id,
    name: c.name || '',
    email: normalizeEmail(c.email),
    phone: c.phone || ''
  };
  return {
    ...sanitized,
    profileComplete: isCustomerProfileComplete(sanitized)
  };
}

export function validateCustomerProfileFields({ name, phone }) {
  const cleanName = String(name || '').trim();
  const cleanPhone = normalizePhone(phone);
  if (cleanName.length < 2 || cleanName.length > 60) {
    throw Object.assign(new Error('Please enter your full name (2–60 characters).'), { statusCode: 400 });
  }
  if (cleanPhone.length < 10 || cleanPhone.length > 15) {
    throw Object.assign(new Error('Please enter a valid 10-digit contact phone number.'), { statusCode: 400 });
  }
  return { cleanName, cleanPhone };
}

export async function getAllCustomers() {
  if (useSupabase()) {
    const rows = await sbFetch('customers?select=id,auth_user_id,name,email,phone,created_at&order=created_at.desc&limit=500');
    return (rows || []).map((c) => ({
      id: c.id,
      name: c.name || '',
      email: c.email || '',
      phone: c.phone || '',
      created_at: c.created_at || null
    }));
  }
  const db = readLocalDb();
  return (db.customers || []).map((c) => ({
    id: c.id,
    name: c.name || '',
    email: c.email || '',
    phone: c.phone || '',
    created_at: c.created_at || null
  }));
}

export async function getCustomerById(customerId) {
  if (!customerId) return null;
  if (useSupabase()) {
    const rows = await sbFetch(`customers?id=eq.${encodeURIComponent(customerId)}&select=id,auth_user_id,name,email,phone&limit=1`);
    return rows && rows[0] ? sanitizeCustomer(rows[0]) : null;
  }
  const db = readLocalDb();
  const found = (db.customers || []).find((c) => c.id === customerId);
  return sanitizeCustomer(found);
}

// Link or create a customer profile strictly from a verified Supabase Google Auth user.
// Preserves existing customer records/orders by matching auth_user_id first, then verified email.
export async function upsertCustomerFromGoogleAuth({ authUserId, email, name }) {
  const cleanAuthId = String(authUserId || '').trim();
  const cleanEmail = normalizeEmail(email);
  const cleanName = String(name || '').trim().slice(0, 60);
  if (!cleanAuthId || !cleanEmail) {
    throw Object.assign(new Error('Verified Google user ID and email are required.'), { statusCode: 400 });
  }

  const now = new Date().toISOString();

  if (useSupabase()) {
    // 1. Lookup by stable Supabase Auth user ID
    const byAuth = await sbFetch(
      `customers?auth_user_id=eq.${encodeURIComponent(cleanAuthId)}&select=id,auth_user_id,name,email,phone&limit=1`
    );
    if (byAuth && byAuth[0]) {
      const existing = byAuth[0];
      const patch = { email: cleanEmail, updated_at: now };
      if (!String(existing.name || '').trim() && cleanName) patch.name = cleanName;
      const updated = await sbFetch(`customers?id=eq.${encodeURIComponent(existing.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(patch)
      });
      return sanitizeCustomer((updated && updated[0]) || { ...existing, ...patch });
    }

    // 2. Link legacy customer row with matching verified email (if not linked to another auth user)
    const byEmail = await sbFetch(
      `customers?email=ilike.${encodeURIComponent(cleanEmail)}&select=id,auth_user_id,name,email,phone&limit=1`
    );
    if (byEmail && byEmail[0] && !byEmail[0].auth_user_id) {
      const existing = byEmail[0];
      const patch = { auth_user_id: cleanAuthId, email: cleanEmail, updated_at: now };
      if (!String(existing.name || '').trim() && cleanName) patch.name = cleanName;
      const linked = await sbFetch(`customers?id=eq.${encodeURIComponent(existing.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(patch)
      });
      return sanitizeCustomer((linked && linked[0]) || { ...existing, ...patch });
    }

    // 3. Create new customer profile (phone remains null until customer provides contact phone)
    const newCustomer = {
      id: `cust-${crypto.randomBytes(6).toString('hex')}`,
      auth_user_id: cleanAuthId,
      name: cleanName,
      email: cleanEmail,
      phone: null,
      password_hash: null,
      created_at: now,
      updated_at: now
    };
    const created = await sbFetch('customers', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(newCustomer)
    });
    return sanitizeCustomer(created[0]);
  }

  // Local development fallback
  const db = readLocalDb();
  let idx = (db.customers || []).findIndex((c) => c.auth_user_id === cleanAuthId);
  if (idx === -1) {
    idx = (db.customers || []).findIndex((c) => !c.auth_user_id && normalizeEmail(c.email) === cleanEmail);
  }
  if (idx !== -1) {
    const existing = db.customers[idx];
    db.customers[idx] = {
      ...existing,
      auth_user_id: cleanAuthId,
      email: cleanEmail,
      name: String(existing.name || '').trim() || cleanName,
      updated_at: now
    };
    writeLocalDb(db);
    return sanitizeCustomer(db.customers[idx]);
  }

  const newCustomer = {
    id: `cust-${crypto.randomBytes(6).toString('hex')}`,
    auth_user_id: cleanAuthId,
    name: cleanName,
    email: cleanEmail,
    phone: null,
    password_hash: null,
    created_at: now,
    updated_at: now
  };
  db.customers.push(newCustomer);
  writeLocalDb(db);
  return sanitizeCustomer(newCustomer);
}

// Updates customer name and contact phone number. Verified Google email is never changed from client input.
export async function updateCustomerProfile({ customerId, name, phone }) {
  const { cleanName, cleanPhone } = validateCustomerProfileFields({ name, phone });
  const patch = {
    name: cleanName,
    phone: cleanPhone,
    updated_at: new Date().toISOString()
  };

  if (useSupabase()) {
    const conflict = await sbFetch(
      `customers?phone=eq.${encodeURIComponent(cleanPhone)}&id=neq.${encodeURIComponent(customerId)}&select=id&limit=1`
    );
    if (conflict && conflict.length > 0) {
      throw Object.assign(new Error('That phone number is already used by another account.'), { statusCode: 409 });
    }
    const rows = await sbFetch(`customers?id=eq.${encodeURIComponent(customerId)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch)
    });
    if (!rows || !rows[0]) {
      throw Object.assign(new Error('Customer account not found.'), { statusCode: 404 });
    }
    return sanitizeCustomer(rows[0]);
  }

  const db = readLocalDb();
  const idx = (db.customers || []).findIndex((c) => c.id === customerId);
  if (idx === -1) {
    throw Object.assign(new Error('Customer account not found.'), { statusCode: 404 });
  }
  if (db.customers.some((c, i) => i !== idx && normalizePhone(c.phone) === cleanPhone)) {
    throw Object.assign(new Error('That phone number is already used by another account.'), { statusCode: 409 });
  }
  db.customers[idx] = { ...db.customers[idx], ...patch };
  writeLocalDb(db);
  return sanitizeCustomer(db.customers[idx]);
}

export async function getFullState() {
  if (useSupabase()) {
    const [settingsRows, menuRows, orderRows] = await Promise.all([
      sbFetch('canteen_settings?id=eq.1&select=*'),
      sbFetch('menu_items?select=*&order=category.asc,name.asc'),
      sbFetch('orders?select=*&order=created_at.desc&limit=100')
    ]);
    const settings = settingsRows[0] || {
      id: 1,
      canteen_name: 'Dood',
      accepting_orders: true,
      canteen_status: 'open',
      platform_fee: PLATFORM_FEE
    };
    settings.platform_fee = PLATFORM_FEE;
    if (!settings.canteen_status) {
      settings.canteen_status = settings.accepting_orders === false ? 'paused' : 'open';
    }
    return {
      settings,
      menu: menuRows || [],
      orders: orderRows || [],
      storageMode: 'supabase'
    };
  }

  const db = readLocalDb();
  db.settings.platform_fee = PLATFORM_FEE;
  if (!db.settings.canteen_status) {
    db.settings.canteen_status = db.settings.accepting_orders === false ? 'paused' : 'open';
  }
  return {
    settings: db.settings,
    menu: db.menu,
    orders: [...db.orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    storageMode: 'local-file'
  };
}

export async function createOrder({ customerId, customerName, customerPhone, diningMode, items, paymentMethod, clientRequestId }) {
  const cleanName = String(customerName || '').trim();
  const cleanPhone = String(customerPhone || '').trim();
  const cleanReqId = typeof clientRequestId === 'string' && clientRequestId.trim().length >= 8
    ? clientRequestId.trim().slice(0, 80)
    : null;

  if (!cleanName || cleanName.length > 60) {
    throw Object.assign(new Error('Please complete your profile name before placing the order.'), { statusCode: 400 });
  }
  if (!['dine_in', 'takeaway'].includes(diningMode)) {
    throw Object.assign(new Error('Choose either Dine-in or Takeaway.'), { statusCode: 400 });
  }
  if (!['upi_sim', 'cash_at_takeaway'].includes(paymentMethod)) {
    throw Object.assign(new Error('Choose a valid payment method.'), { statusCode: 400 });
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw Object.assign(new Error('Your cart is empty.'), { statusCode: 400 });
  }

  if (cleanReqId) {
    if (useSupabase()) {
      const dupRows = await sbFetch(`orders?client_request_id=eq.${encodeURIComponent(cleanReqId)}&select=*&limit=1`);
      if (dupRows && dupRows[0]) return { order: dupRows[0], deduplicated: true };
    } else {
      const db = readLocalDb();
      const dup = db.orders.find((o) => o.client_request_id === cleanReqId);
      if (dup) return { order: dup, deduplicated: true };
    }
  }

  const state = await getFullState();
  const cStatus = state.settings.canteen_status || (state.settings.accepting_orders ? 'open' : 'paused');
  if (cStatus !== 'open' || !state.settings.accepting_orders) {
    throw Object.assign(
      new Error(
        cStatus === 'closed'
          ? 'The canteen is currently closed. Please check back when it reopens.'
          : 'New orders are currently paused by the canteen. Please check back shortly.'
      ),
      { statusCode: 409 }
    );
  }

  const menuById = new Map(state.menu.map((m) => [m.id, m]));
  const normalizedItems = [];
  let subtotal = 0;
  let packagingTotal = 0;

  for (const reqItem of items) {
    const qty = Number(reqItem.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 25) {
      throw Object.assign(new Error('Each item quantity must be between 1 and 25.'), { statusCode: 400 });
    }
    const menuItem = menuById.get(reqItem.itemId);
    if (!menuItem) {
      throw Object.assign(new Error('One of the items in your cart is no longer on the menu.'), { statusCode: 400 });
    }
    if (!menuItem.is_available) {
      throw Object.assign(
        new Error(`${menuItem.name} is currently unavailable. Please remove it from your cart to continue.`),
        { statusCode: 409 }
      );
    }
    const unitPrice = Number(menuItem.price);
    const packagingCharge = TAKEAWAY_PACKAGING_FEE;
    subtotal += unitPrice * qty;
    if (diningMode === 'takeaway') packagingTotal += packagingCharge * qty;
    normalizedItems.push({ itemId: menuItem.id, name: menuItem.name, qty, unitPrice, packagingCharge });
  }

  const platformFee = PLATFORM_FEE;
  const total = subtotal + packagingTotal + platformFee;
  const existingNumbers = state.orders
    .map((o) => Number(String(o.order_number || '').replace(/\D/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0);
  const nextNum = (existingNumbers.length ? Math.max(...existingNumbers) : 100) + 1;
  const now = new Date().toISOString();

  const newOrder = {
    id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    order_number: `RG-${nextNum}`,
    customer_id: customerId || null,
    customer_name: cleanName,
    customer_phone: cleanPhone,
    dining_mode: diningMode,
    items: normalizedItems,
    subtotal,
    packaging_total: packagingTotal,
    platform_fee: platformFee,
    total,
    payment_method: paymentMethod,
    payment_status: paymentMethod === 'cash_at_takeaway' ? 'unpaid_cash' : 'paid_simulated',
    status: 'new',
    client_request_id: cleanReqId,
    cancelled_at: null,
    cancellation_seen_by_owner: false,
    created_at: now,
    updated_at: now
  };

  if (useSupabase()) {
    const rows = await sbFetch('orders', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(newOrder)
    });
    return { order: rows[0], deduplicated: false };
  }

  const db = readLocalDb();
  db.orders.unshift({ ...newOrder, accepted_at: null, ready_at: null, cash_collected_at: null });
  writeLocalDb(db);
  return { order: db.orders[0], deduplicated: false };
}

export async function updateOrder({ orderId, action, items, isOwner, customerId = null }) {
  if (!orderId || !action) {
    throw Object.assign(new Error('orderId and action are required.'), { statusCode: 400 });
  }

  const state = await getFullState();
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) {
    throw Object.assign(new Error('Order not found.'), { statusCode: 404 });
  }

  const nowIso = new Date().toISOString();
  const patch = { updated_at: nowIso };
  const localExtra = {};

  if (action === 'cancel') {
    if (!isOwner && (!customerId || !order.customer_id || order.customer_id !== customerId)) {
      throw Object.assign(new Error('You can only cancel your own order.'), { statusCode: 403 });
    }
    if (order.status !== 'new') {
      throw Object.assign(new Error('Cancellation is no longer available because the canteen has already accepted this order.'), { statusCode: 409 });
    }
    patch.status = 'cancelled';
    patch.cancelled_at = nowIso;
    patch.cancellation_seen_by_owner = false;
  } else if (action === 'edit_items') {
    if (!isOwner && (!customerId || !order.customer_id || order.customer_id !== customerId)) {
      throw Object.assign(new Error('You can only edit your own order.'), { statusCode: 403 });
    }
    if (order.status !== 'new') {
      throw Object.assign(new Error('Editing is no longer available because the canteen has already accepted this order.'), { statusCode: 409 });
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw Object.assign(new Error('Your order must contain at least one item.'), { statusCode: 400 });
    }
    const menuById = new Map(state.menu.map((m) => [m.id, m]));
    const normalizedItems = [];
    let subtotal = 0;
    let packagingTotal = 0;
    for (const reqItem of items) {
      const qty = Number(reqItem.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > 25) {
        throw Object.assign(new Error('Each item quantity must be between 1 and 25.'), { statusCode: 400 });
      }
      const menuItem = menuById.get(reqItem.itemId);
      if (!menuItem) throw Object.assign(new Error('One of the selected items is no longer on the menu.'), { statusCode: 400 });
      if (!menuItem.is_available) {
        throw Object.assign(new Error(`${menuItem.name} is currently unavailable. Please remove it to save your edit.`), { statusCode: 409 });
      }
      const unitPrice = Number(menuItem.price);
      const packagingCharge = TAKEAWAY_PACKAGING_FEE;
      subtotal += unitPrice * qty;
      if (order.dining_mode === 'takeaway') packagingTotal += packagingCharge * qty;
      normalizedItems.push({ itemId: menuItem.id, name: menuItem.name, qty, unitPrice, packagingCharge });
    }
    patch.items = normalizedItems;
    patch.subtotal = subtotal;
    patch.packaging_total = packagingTotal;
    patch.platform_fee = PLATFORM_FEE;
    patch.total = subtotal + packagingTotal + PLATFORM_FEE;
  } else {
    if (!isOwner) {
      throw Object.assign(new Error('Owner sign-in is required for this action.'), { statusCode: 401 });
    }
    switch (action) {
      case 'accept':
        if (order.status !== 'new') throw Object.assign(new Error('Only new orders can be accepted.'), { statusCode: 409 });
        patch.status = 'confirmed';
        localExtra.accepted_at = nowIso;
        break;
      case 'mark_ready':
        if (!['confirmed', 'preparing'].includes(order.status)) {
          throw Object.assign(new Error('Only accepted orders can be marked ready.'), { statusCode: 409 });
        }
        patch.status = 'ready';
        if (!order.accepted_at) localExtra.accepted_at = nowIso;
        localExtra.ready_at = nowIso;
        break;
      case 'mark_cash_received':
        if (order.payment_method !== 'cash_at_takeaway') {
          throw Object.assign(new Error('This order is not a Cash at takeaway order.'), { statusCode: 400 });
        }
        if (['declined', 'cancelled'].includes(order.status)) {
          throw Object.assign(new Error('Cannot mark cash received on a cancelled order.'), { statusCode: 409 });
        }
        if (order.payment_status === 'cash_received') {
          throw Object.assign(new Error('Cash has already been marked as received for this order.'), { statusCode: 409 });
        }
        patch.payment_status = 'cash_received';
        localExtra.cash_collected_at = nowIso;
        break;
      case 'dismiss_cancellation':
        patch.cancellation_seen_by_owner = true;
        break;
      default:
        throw Object.assign(new Error('Unknown order action.'), { statusCode: 400 });
    }
  }

  if (useSupabase()) {
    const rows = await sbFetch(`orders?id=eq.${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch)
    });
    return rows[0];
  }

  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.id === orderId);
  db.orders[idx] = { ...db.orders[idx], ...patch, ...localExtra };
  writeLocalDb(db);
  return db.orders[idx];
}

export async function addMenuItem(payload) {
  const name = String(payload.name || '').trim();
  const category = String(payload.category || 'Quick Snacks').trim();
  const description = String(payload.description || '').trim();
  const price = Number(payload.price);
  const packagingCharge = Number(payload.packaging_charge ?? 5);
  const prepMinutes = Number(payload.prep_minutes || 8);
  const imageUrl = String(payload.image_url || '/images/samosa-plate.jpg').trim();

  if (!name || !Number.isFinite(price) || price <= 0 || !Number.isFinite(packagingCharge) || packagingCharge < 0) {
    throw Object.assign(new Error('Provide a valid item name, price, and packaging charge.'), { statusCode: 400 });
  }

  const newItem = {
    id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    category,
    description: description || 'Freshly prepared at the canteen counter.',
    price: Math.round(price),
    packaging_charge: Math.round(packagingCharge),
    is_available: payload.is_available !== false,
    image_url: imageUrl,
    prep_minutes: Math.max(1, Math.round(prepMinutes)),
    updated_at: new Date().toISOString()
  };

  if (useSupabase()) {
    const rows = await sbFetch('menu_items', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(newItem)
    });
    return rows[0];
  }

  const db = readLocalDb();
  db.menu.push(newItem);
  writeLocalDb(db);
  return newItem;
}

export async function updateMenuItem(payload) {
  const id = String(payload.id || '').trim();
  if (!id) throw Object.assign(new Error('Menu item id is required.'), { statusCode: 400 });

  const patch = { updated_at: new Date().toISOString() };
  if (payload.name !== undefined) {
    const name = String(payload.name).trim();
    if (!name) throw Object.assign(new Error('Item name cannot be empty.'), { statusCode: 400 });
    patch.name = name;
  }
  if (payload.category !== undefined) patch.category = String(payload.category).trim();
  if (payload.description !== undefined) patch.description = String(payload.description).trim();
  if (payload.price !== undefined) {
    const p = Number(payload.price);
    if (!Number.isFinite(p) || p <= 0) throw Object.assign(new Error('Price must be greater than ₹0.'), { statusCode: 400 });
    patch.price = Math.round(p);
  }
  if (payload.packaging_charge !== undefined) {
    const pkg = Number(payload.packaging_charge);
    if (!Number.isFinite(pkg) || pkg < 0) throw Object.assign(new Error('Packaging charge cannot be negative.'), { statusCode: 400 });
    patch.packaging_charge = Math.round(pkg);
  }
  if (payload.is_available !== undefined) patch.is_available = Boolean(payload.is_available);
  if (payload.prep_minutes !== undefined) patch.prep_minutes = Math.max(1, Math.round(Number(payload.prep_minutes) || 8));

  if (useSupabase()) {
    const rows = await sbFetch(`menu_items?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch)
    });
    return rows[0];
  }

  const db = readLocalDb();
  const idx = db.menu.findIndex((m) => m.id === id);
  if (idx === -1) throw Object.assign(new Error('Menu item not found.'), { statusCode: 404 });
  db.menu[idx] = { ...db.menu[idx], ...patch };
  writeLocalDb(db);
  return db.menu[idx];
}

export async function updateSettings({ accepting_orders, canteen_status }) {
  const validStatus = ['open', 'paused', 'closed'].includes(canteen_status)
    ? canteen_status
    : accepting_orders === false
      ? 'paused'
      : 'open';

  const patch = {
    accepting_orders: validStatus === 'open',
    platform_fee: PLATFORM_FEE,
    updated_at: new Date().toISOString()
  };

  if (useSupabase()) {
    try {
      const rows = await sbFetch('canteen_settings?id=eq.1', {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ ...patch, canteen_status: validStatus })
      });
      return { ...rows[0], canteen_status: validStatus };
    } catch {
      const rows = await sbFetch('canteen_settings?id=eq.1', {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(patch)
      });
      return { ...rows[0], canteen_status: validStatus };
    }
  }

  const db = readLocalDb();
  db.settings = { ...db.settings, ...patch, canteen_status: validStatus };
  writeLocalDb(db);
  return db.settings;
}

export async function resetDemoData() {
  const seed = createSeedData();

  if (useSupabase()) {
    await sbFetch('orders?id=neq.__none__', { method: 'DELETE' });
    await sbFetch('menu_items?id=neq.__none__', { method: 'DELETE' });
    await sbFetch('canteen_settings?id=eq.1', {
      method: 'PATCH',
      body: JSON.stringify({
        canteen_name: seed.settings.canteen_name,
        accepting_orders: true,
        platform_fee: PLATFORM_FEE,
        updated_at: new Date().toISOString()
      })
    });
    await sbFetch('menu_items', { method: 'POST', body: JSON.stringify(seed.menu) });
    await sbFetch('orders', { method: 'POST', body: JSON.stringify(seed.orders) });
    return getFullState();
  }

  const existing = readLocalDb();
  seed.customers = existing.customers || [];
  writeLocalDb(seed);
  return getFullState();
}
