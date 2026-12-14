// Data access layer supporting Supabase Postgres (via server-only Service Role Key)
// and a local JSON file fallback when SUPABASE_URL is not set (for local development).

const fs = require('fs');
const path = require('path');
const { PLATFORM_FEE, getInitialSettings, getInitialMenu, getInitialOrders } = require('./seed');

const LOCAL_DB_PATH = path.join(process.cwd(), '.local-demo-data.json');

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
  const resp = await fetch(`${baseUrl}/rest/v1/${endpoint}`, {
    ...options,
    headers
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Supabase error (${resp.status}): ${errText}`);
  }
  const text = await resp.text();
  return text ? JSON.parse(text) : null;
}

// --- Local JSON file store fallback ---
function readLocalDb() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initial = {
      settings: getInitialSettings(),
      menu: getInitialMenu(),
      orders: getInitialOrders()
    };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf8'));
}

function writeLocalDb(data) {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// --- Public State Read ---
async function getFullState() {
  if (useSupabase()) {
    const [settingsRows, menu, orders] = await Promise.all([
      sbFetch('canteen_settings?id=eq.1&select=*'),
      sbFetch('menu_items?select=*&order=category.asc,name.asc'),
      sbFetch('orders?select=*&order=created_at.desc&limit=100')
    ]);
    return {
      backend: 'supabase',
      settings: (settingsRows && settingsRows[0]) || getInitialSettings(),
      menu: menu || [],
      orders: orders || []
    };
  }
  const db = readLocalDb();
  return {
    backend: 'local-file',
    settings: db.settings,
    menu: db.menu,
    orders: [...db.orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  };
}

// --- Trusted Server-Side Order Creation ---
async function createOrder({ customerName, diningMode, items, paymentMethod }) {
  const cleanName = typeof customerName === 'string' ? customerName.trim().slice(0, 60) : '';
  if (!cleanName) {
    throw Object.assign(new Error('Please enter your name before placing the order.'), { statusCode: 400 });
  }
  if (!['dine_in', 'takeaway'].includes(diningMode)) {
    throw Object.assign(new Error('Choose either Dine-in or Takeaway.'), { statusCode: 400 });
  }
  if (!['upi_sim', 'card_sim', 'cash_at_takeaway'].includes(paymentMethod)) {
    throw Object.assign(new Error('Choose a valid demo payment method.'), { statusCode: 400 });
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw Object.assign(new Error('Your cart is empty.'), { statusCode: 400 });
  }

  const state = await getFullState();
  if (!state.settings.accepting_orders) {
    throw Object.assign(
      new Error('The canteen is temporarily paused for new orders. Please try again in a few minutes.'),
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
    const packagingCharge = Number(menuItem.packaging_charge || 0);
    subtotal += unitPrice * qty;
    if (diningMode === 'takeaway') {
      packagingTotal += packagingCharge * qty;
    }

    normalizedItems.push({
      itemId: menuItem.id,
      name: menuItem.name,
      qty,
      unitPrice,
      packagingCharge
    });
  }

  const platformFee = Number(state.settings.platform_fee ?? PLATFORM_FEE);
  const total = subtotal + packagingTotal + platformFee;

  // Generate sequential readable order number
  const maxNum = state.orders.reduce((max, o) => {
    const match = String(o.order_number || '').match(/(\d+)$/);
    return match ? Math.max(max, parseInt(match[1], 10)) : max;
  }, 100);
  const nextNum = maxNum + 1;
  const now = new Date().toISOString();

  const newOrder = {
    id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    order_number: `RG-${nextNum}`,
    customer_name: cleanName,
    dining_mode: diningMode,
    items: normalizedItems,
    subtotal,
    packaging_total: packagingTotal,
    platform_fee: platformFee,
    total,
    payment_method: paymentMethod,
    payment_status: paymentMethod === 'cash_at_takeaway' ? 'unpaid_cash' : 'paid_simulated',
    status: 'new',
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
    return rows[0];
  }

  const db = readLocalDb();
  db.orders.unshift(newOrder);
  writeLocalDb(db);
  return newOrder;
}

// --- Order Updates (Customer Cancel OR Owner Actions) ---
async function updateOrder({ orderId, action, items, isOwner }) {
  if (!orderId || !action) {
    throw Object.assign(new Error('orderId and action are required.'), { statusCode: 400 });
  }

  const state = await getFullState();
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) {
    throw Object.assign(new Error('Order not found.'), { statusCode: 404 });
  }

  const patch = { updated_at: new Date().toISOString() };

  if (action === 'cancel') {
    if (order.status !== 'new') {
      throw Object.assign(
        new Error('Cancellation is no longer available because the canteen has already accepted this order.'),
        { statusCode: 409 }
      );
    }
    patch.status = 'cancelled';
    patch.cancellation_seen_by_owner = false;
  } else if (action === 'edit_items') {
    if (order.status !== 'new') {
      throw Object.assign(
        new Error('Editing is no longer available because the canteen has already accepted this order.'),
        { statusCode: 409 }
      );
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
      if (!menuItem) {
        throw Object.assign(new Error('One of the selected items is no longer on the menu.'), { statusCode: 400 });
      }
      if (!menuItem.is_available) {
        throw Object.assign(
          new Error(`${menuItem.name} is currently unavailable. Please remove it to save your edit.`),
          { statusCode: 409 }
        );
      }
      const unitPrice = Number(menuItem.price);
      const packagingCharge = Number(menuItem.packaging_charge || 0);
      subtotal += unitPrice * qty;
      if (order.dining_mode === 'takeaway') {
        packagingTotal += packagingCharge * qty;
      }
      normalizedItems.push({
        itemId: menuItem.id,
        name: menuItem.name,
        qty,
        unitPrice,
        packagingCharge
      });
    }
    const platformFee = 1;
    patch.items = normalizedItems;
    patch.subtotal = subtotal;
    patch.packaging_total = packagingTotal;
    patch.platform_fee = platformFee;
    patch.total = subtotal + packagingTotal + platformFee;
  } else {
    if (!isOwner) {
      throw Object.assign(new Error('Owner sign-in is required for this action.'), { statusCode: 401 });
    }
    switch (action) {
      case 'accept':
        if (order.status !== 'new') {
          throw Object.assign(new Error('Only new orders can be accepted.'), { statusCode: 409 });
        }
        patch.status = 'confirmed';
        break;
      case 'decline':
        if (order.status !== 'new') {
          throw Object.assign(new Error('Only new orders can be declined.'), { statusCode: 409 });
        }
        patch.status = 'declined';
        break;
      case 'mark_ready':
        if (!['confirmed', 'preparing'].includes(order.status)) {
          throw Object.assign(new Error('Only accepted orders can be marked ready.'), { statusCode: 409 });
        }
        patch.status = 'ready';
        break;
      case 'mark_cash_received':
        if (order.payment_method !== 'cash_at_takeaway') {
          throw Object.assign(new Error('This order is not a Cash at takeaway order.'), { statusCode: 400 });
        }
        if (['declined', 'cancelled'].includes(order.status)) {
          throw Object.assign(new Error('Cannot mark cash received on a declined or cancelled order.'), { statusCode: 409 });
        }
        if (order.payment_status === 'cash_received') {
          throw Object.assign(new Error('Cash has already been marked as received for this order.'), { statusCode: 409 });
        }
        patch.payment_status = 'cash_received';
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
  db.orders[idx] = { ...db.orders[idx], ...patch };
  writeLocalDb(db);
  return db.orders[idx];
}

// --- Menu Management (Owner Only) ---
async function addMenuItem(input) {
  const name = String(input.name || '').trim().slice(0, 80);
  const category = String(input.category || 'Quick Snacks').trim().slice(0, 40);
  const description = String(input.description || '').trim().slice(0, 220);
  const price = Number(input.price);
  const packagingCharge = Number(input.packaging_charge ?? 0);
  const prepMinutes = Number(input.prep_minutes ?? 8);

  if (!name) throw Object.assign(new Error('Item name is required.'), { statusCode: 400 });
  if (!Number.isFinite(price) || price <= 0) throw Object.assign(new Error('Price must be greater than 0.'), { statusCode: 400 });
  if (!Number.isFinite(packagingCharge) || packagingCharge < 0) {
    throw Object.assign(new Error('Packaging charge cannot be negative.'), { statusCode: 400 });
  }

  const newItem = {
    id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    category,
    description: description || 'Freshly prepared at RestoGo Canteen.',
    price: Math.round(price),
    packaging_charge: Math.round(packagingCharge),
    is_available: input.is_available !== false,
    image_url: input.image_url || '/images/samosa-plate.jpg',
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

async function updateMenuItem(input) {
  const id = String(input.id || '').trim();
  if (!id) throw Object.assign(new Error('Menu item id is required.'), { statusCode: 400 });

  const patch = { updated_at: new Date().toISOString() };
  if (input.name !== undefined) {
    const n = String(input.name).trim().slice(0, 80);
    if (!n) throw Object.assign(new Error('Item name cannot be empty.'), { statusCode: 400 });
    patch.name = n;
  }
  if (input.category !== undefined) patch.category = String(input.category).trim().slice(0, 40);
  if (input.description !== undefined) patch.description = String(input.description).trim().slice(0, 220);
  if (input.price !== undefined) {
    const p = Number(input.price);
    if (!Number.isFinite(p) || p <= 0) throw Object.assign(new Error('Price must be greater than 0.'), { statusCode: 400 });
    patch.price = Math.round(p);
  }
  if (input.packaging_charge !== undefined) {
    const pkg = Number(input.packaging_charge);
    if (!Number.isFinite(pkg) || pkg < 0) throw Object.assign(new Error('Packaging charge cannot be negative.'), { statusCode: 400 });
    patch.packaging_charge = Math.round(pkg);
  }
  if (input.is_available !== undefined) patch.is_available = Boolean(input.is_available);

  if (useSupabase()) {
    const rows = await sbFetch(`menu_items?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch)
    });
    if (!rows || !rows.length) throw Object.assign(new Error('Menu item not found.'), { statusCode: 404 });
    return rows[0];
  }

  const db = readLocalDb();
  const idx = db.menu.findIndex((m) => m.id === id);
  if (idx === -1) throw Object.assign(new Error('Menu item not found.'), { statusCode: 404 });
  db.menu[idx] = { ...db.menu[idx], ...patch };
  writeLocalDb(db);
  return db.menu[idx];
}

// --- Settings Update (Owner Only) ---
async function updateSettings({ accepting_orders }) {
  const patch = {
    accepting_orders: Boolean(accepting_orders),
    updated_at: new Date().toISOString()
  };

  if (useSupabase()) {
    const rows = await sbFetch('canteen_settings?id=eq.1', {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch)
    });
    return rows[0];
  }

  const db = readLocalDb();
  db.settings = { ...db.settings, ...patch };
  writeLocalDb(db);
  return db.settings;
}

// --- Reset Demo Data (Owner Only) ---
async function resetDemoData() {
  const settings = getInitialSettings();
  const menu = getInitialMenu();
  const orders = getInitialOrders();

  if (useSupabase()) {
    // Clear existing orders & menu, then re-seed cleanly
    await sbFetch('orders?id=neq.__none__', { method: 'DELETE' });
    await sbFetch('menu_items?id=neq.__none__', { method: 'DELETE' });
    await sbFetch('canteen_settings?id=eq.1', {
      method: 'PATCH',
      body: JSON.stringify({
        canteen_name: settings.canteen_name,
        accepting_orders: settings.accepting_orders,
        platform_fee: settings.platform_fee,
        updated_at: settings.updated_at
      })
    });
    await sbFetch('menu_items', { method: 'POST', body: JSON.stringify(menu) });
    await sbFetch('orders', { method: 'POST', body: JSON.stringify(orders) });
    return getFullState();
  }

  writeLocalDb({ settings, menu, orders });
  return getFullState();
}

module.exports = {
  getFullState,
  createOrder,
  updateOrder,
  addMenuItem,
  updateMenuItem,
  updateSettings,
  resetDemoData
};
