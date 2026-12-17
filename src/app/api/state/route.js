import { jsonResponse } from '@/lib/server/http';
import { getFullState, getCustomerById } from '@/lib/server/store';
import {
  isOwnerAuthenticated,
  getAuthenticatedCustomerId,
  isSmsProviderConfigured
} from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const state = await getFullState();
    const ownerAuthenticated = isOwnerAuthenticated(request);
    const customerId = getAuthenticatedCustomerId(request);
    const customer = customerId ? await getCustomerById(customerId) : null;

    const safeOrders = state.orders.map((o) => {
      if (ownerAuthenticated) return o;
      if (customer && o.customer_id && o.customer_id === customer.id) return o;
      const { customer_phone, ...publicOrder } = o;
      return publicOrder;
    });

    return jsonResponse({
      ...state,
      orders: safeOrders,
      ownerAuthenticated,
      customer,
      otpConfigured: isSmsProviderConfigured()
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load canteen data.' }, err.statusCode || 500);
  }
}
