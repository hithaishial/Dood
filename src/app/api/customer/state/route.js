import { jsonResponse } from '@/lib/server/http';
import { getPublicState, getOrdersForCustomer, getCustomerById } from '@/lib/server/store';
import { getAuthenticatedCustomerId, isSmsProviderConfigured } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    const customer = customerId ? await getCustomerById(customerId) : null;
    const [state, ownOrders] = await Promise.all([
      getPublicState(),
      customer ? getOrdersForCustomer(customer.id) : Promise.resolve([])
    ]);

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
