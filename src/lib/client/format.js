export function formatRupees(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export function normalizePhoneClient(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function getCanteenStatus(settings) {
  const s = settings || {};
  if (s.canteen_status === 'closed' || s.canteen_status === 'paused' || s.canteen_status === 'open') {
    return s.canteen_status;
  }
  return s.accepting_orders === false ? 'paused' : 'open';
}

export function isToday(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function isThisWeek(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = startOfToday.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMonday = day === 0 ? 6 : day - 1;
  const weekStart = new Date(startOfToday);
  weekStart.setDate(startOfToday.getDate() - diffToMonday);
  return d >= weekStart && d <= now;
}

export function isThisMonth(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function isThisYear(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear();
}

export function timeAgo(iso) {
  if (!iso) return '';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin === 1) return '1 min ago';
  if (diffMin < 60) return `${diffMin} mins ago`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs === 1) return '1 hr ago';
  return `${hrs} hrs ago`;
}

export function formatClockTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function formatDateTimeShort(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '—';
  }
}

export function paymentMethodLabel(method) {
  if (method === 'upi_sim') return 'UPI';
  if (method === 'card_sim') return 'Credit / Debit Card';
  if (method === 'cash_at_takeaway') return 'Cash at takeaway (CAT)';
  return method || 'UPI';
}

export function paymentBadgeInfo(order) {
  if (order.payment_method === 'cash_at_takeaway') {
    if (order.payment_status === 'cash_received') {
      return { text: 'Cash received', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    }
    return { text: 'Unpaid cash', cls: 'bg-amber-50 text-amber-900 border-amber-300' };
  }
  return { text: 'Paid online', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
}

export function formatPackagingBreakdown(lineItems) {
  const pkgItems = (lineItems || []).filter((li) => li.packaging_charge > 0);
  if (!pkgItems.length) return '';
  const totalQty = pkgItems.reduce((s, li) => s + li.qty, 0);
  const firstCharge = pkgItems[0].packaging_charge;
  const allSame = pkgItems.every((li) => li.packaging_charge === firstCharge);
  if (allSame) {
    return `${formatRupees(firstCharge)} × ${totalQty} ${totalQty === 1 ? 'item' : 'items'}`;
  }
  return pkgItems.map((li) => `${li.name}: ${formatRupees(li.packaging_charge)} × ${li.qty}`).join(' • ');
}

export function generateClientRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
