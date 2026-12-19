import { jsonResponse } from '@/lib/server/http';
import { getFullState, getAllCustomers } from '@/lib/server/store';
import { isAdminAuthenticated } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    if (!isAdminAuthenticated(request)) {
      return jsonResponse({ error: 'Admin sign-in is required.' }, 401);
    }
    const [state, customers] = await Promise.all([
      getFullState(),
      getAllCustomers()
    ]);

    const nonCancelledOrders = (state.orders || []).filter((o) => o.status !== 'cancelled' && o.status !== 'declined');
    const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

    return jsonResponse({
      settings: state.settings,
      menu: state.menu,
      orders: state.orders,
      customers,
      storageMode: state.storageMode,
      summary: {
        totalOrders: (state.orders || []).length,
        activeOrders: (state.orders || []).filter((o) => ['new', 'confirmed', 'preparing'].includes(o.status)).length,
        totalCustomers: customers.length,
        totalRevenue
      }
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load admin overview.' }, err.statusCode || 500);
  }
}
