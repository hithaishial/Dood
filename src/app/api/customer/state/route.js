import {
  getAuthenticatedCustomerId,
  isGoogleAuthConfigured
} from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';
import { getCustomerById, getFullState } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const state = await getFullState();
    const customerId = getAuthenticatedCustomerId(request);
    const customer = customerId ? await getCustomerById(customerId) : null;
    const myOrders = customer
      ? state.orders.filter((o) => o.customer_id === customer.id)
      : [];

    return jsonResponse({
      settings: state.settings,
      menu: state.menu,
      orders: myOrders,
      customer,
      googleAuthConfigured: isGoogleAuthConfigured(),
      storageMode: state.storageMode
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load customer state.' }, err.statusCode || 500);
  }
}
