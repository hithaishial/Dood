import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { updateOrder } from '@/lib/server/store';
import { isOwnerAuthenticated } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

const OWNER_ALLOWED_ACTIONS = ['accept', 'mark_ready', 'mark_cash_received', 'dismiss_cancellation', 'cancel'];

export async function PATCH(request) {
  try {
    if (!isOwnerAuthenticated(request)) {
      return jsonResponse({ error: 'Owner sign-in is required for this action.' }, 401);
    }
    const body = await readJsonBody(request);
    if (!OWNER_ALLOWED_ACTIONS.includes(body.action)) {
      return jsonResponse({ error: 'Unsupported owner order action.' }, 400);
    }
    const order = await updateOrder({
      orderId: body.orderId,
      action: body.action,
      items: body.items,
      isOwner: true
    });
    return jsonResponse({ order });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update order.' }, err.statusCode || 500);
  }
}
