import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { createOrder, updateOrder, getCustomerById } from '@/lib/server/store';
import { getAuthenticatedCustomerId } from '@/lib/server/auth';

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
    return jsonResponse({ error: err.message || 'Could not place order.' }, err.statusCode || 500);
  }
}

export async function PATCH(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    if (!customerId) {
      return jsonResponse({ error: 'Please log in to modify your order.' }, 401);
    }
    const body = await readJsonBody(request);
    if (!['cancel', 'edit_items'].includes(body.action)) {
      return jsonResponse({ error: 'Customers can only cancel or edit their own new orders.' }, 403);
    }
    const order = await updateOrder({
      orderId: body.orderId,
      action: body.action,
      items: body.items,
      isOwner: false,
      customerId
    });
    return jsonResponse({ order });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update order.' }, err.statusCode || 500);
  }
}
