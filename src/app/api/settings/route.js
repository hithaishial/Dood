import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { updateSettings } from '@/lib/server/store';
import { isOwnerAuthenticated } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(request) {
  try {
    if (!isOwnerAuthenticated(request)) {
      return jsonResponse({ error: 'Owner sign-in is required to update canteen status.' }, 401);
    }
    const body = await readJsonBody(request);
    const settings = await updateSettings({
      accepting_orders: body.accepting_orders,
      canteen_status: body.canteen_status
    });
    return jsonResponse({ settings });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update settings.' }, err.statusCode || 500);
  }
}
