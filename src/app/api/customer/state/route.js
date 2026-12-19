import { jsonResponse } from '@/lib/server/http';
import { getFullState, getCustomerById } from '@/lib/server/store';
import { getAuthenticatedCustomerId, isSmsProviderConfigured } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const state = await getFullState();
    const customerId = getAuthenticatedCustomerId(request);
    const customer = customerId ? await getCustomerById(customerId) : null;

    // Customers only receive their own orders (no other customers' names or phone numbers)
    const ownOrders = customer
      ? state.orders.filter((o) => o.customer_id && o.customer_id === customer.id)
      : [];

    return jsonResponse({
      settings: state.settings,
      menu: state.menu,
      orders: ownOrders,
      storageMode: state.storageMode,
      customer,
      otpConfigured: isSmsProviderConfigured()
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load customer state.' }, err.statusCode || 500);
  }
}
