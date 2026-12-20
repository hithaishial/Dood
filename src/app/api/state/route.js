import { jsonResponse } from '@/lib/server/http';
import { getPublicState } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Public endpoint intentionally returns only menu and canteen status.
    // Customer, owner, and admin order data use their protected endpoints.
    return jsonResponse(await getPublicState());
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load canteen data.' }, err.statusCode || 500);
  }
}
