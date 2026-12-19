import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { createOrder, updateOrder, getCustomerById } from '@/lib/server/store';
import { isOwnerAuthenticated, getAuthenticatedCustomerId } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    const customerProfile = customerId ? await getCustomerById(customerId) : null;
    if (!customerProfile) {
      return jsonResponse({ error: 'Please log in to place an order.' }, 401);
    }

    const body = await readJsonBody(request);
    const { order, deduplicated } = await createOrder({
      customerId: customerProfile.id,
      customerName: customerProfile.name,
      customerPhone: customerProfile.phone,
      diningMode: body.diningMode,
      items: body.items,
      paymentMethod: body.paymentMethod,
      clientRequestId: body.clientRequestId
    });
    return jsonResponse({ order, deduplicated }, deduplicated ? 200 : 201);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not process order.' }, err.statusCode || 500);
  }
}

export async function PATCH(request) {
  try {
    const body = await readJsonBody(request);
    const order = await updateOrder({
      orderId: body.orderId,
      action: body.action,
      items: body.items,
      isOwner: isOwnerAuthenticated(request),
      customerId: getAuthenticatedCustomerId(request)
    });
    return jsonResponse({ order });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not process order.' }, err.statusCode || 500);
  }
}
