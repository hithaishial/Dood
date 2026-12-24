import { isOwnerAuthenticated } from '@/lib/server/auth';
import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { updateSettings } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function PATCH(request) {
  if (!isOwnerAuthenticated(request)) {
    return jsonResponse({ error: 'Owner sign-in is required.' }, 401);
  }
  try {
    const body = await readJsonBody(request);
    const settings = await updateSettings({
      accepting_orders: body?.accepting_orders,
      canteen_status: body?.canteen_status
    });
    return jsonResponse({ settings }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update settings.' }, err.statusCode || 500);
  }
}
