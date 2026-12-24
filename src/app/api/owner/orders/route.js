import { isOwnerAuthenticated } from '@/lib/server/auth';
import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { updateOrder } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function PATCH(request) {
  if (!isOwnerAuthenticated(request)) {
    return jsonResponse({ error: 'Owner sign-in is required.' }, 401);
  }
  try {
    const body = await readJsonBody(request);
    const order = await updateOrder({
      orderId: body?.orderId,
      action: body?.action,
      items: body?.items,
      isOwner: true
    });
    return jsonResponse({ order });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update order.' }, err.statusCode || 500);
  }
}
