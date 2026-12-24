import { getAuthenticatedCustomerId } from '@/lib/server/auth';
import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { createOrder, getCustomerById, isCustomerProfileComplete, updateOrder } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    if (!customerId) {
      return jsonResponse({ error: 'Please sign in with Google to place an order.' }, 401);
    }
    const customer = await getCustomerById(customerId);
    if (!customer) {
      return jsonResponse({ error: 'Customer account not found. Please sign in again.' }, 401);
    }
    if (!isCustomerProfileComplete(customer)) {
      return jsonResponse(
        { error: 'Please add your name and contact phone number in your profile before placing an order.' },
        400
      );
    }

    const body = await readJsonBody(request);
    const result = await createOrder({
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone || '',
      diningMode: body?.diningMode,
      items: body?.items,
      paymentMethod: body?.paymentMethod,
      clientRequestId: body?.clientRequestId
    });
    return jsonResponse(result, result.deduplicated ? 200 : 201);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not place order.' }, err.statusCode || 500);
  }
}

export async function PATCH(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    if (!customerId) {
      return jsonResponse({ error: 'Please sign in with Google first.' }, 401);
    }
    const body = await readJsonBody(request);
    const action = body?.action;
    if (action !== 'cancel' && action !== 'edit_items') {
      return jsonResponse({ error: 'Customers may only edit or cancel their own new orders.' }, 403);
    }
    const order = await updateOrder({
      orderId: body?.orderId,
      action,
      items: body?.items,
      isOwner: false,
      customerId
    });
    return jsonResponse({ order }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update order.' }, err.statusCode || 500);
  }
}
