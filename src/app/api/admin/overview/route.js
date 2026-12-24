import { isAdminAuthenticated } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';
import { getAllCustomers, getFullState } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!isAdminAuthenticated(request)) {
    return jsonResponse({ error: 'Admin sign-in is required.' }, 401);
  }
  try {
    const [state, customers] = await Promise.all([getFullState(), getAllCustomers()]);
    return jsonResponse({
      settings: state.settings,
      menu: state.menu,
      orders: state.orders,
      customers,
      storageMode: state.storageMode
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load admin overview.' }, err.statusCode || 500);
  }
}
