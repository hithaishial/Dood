import { jsonResponse } from '@/lib/server/http';
import { getFullState } from '@/lib/server/store';
import { isOwnerAuthenticated } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    if (!isOwnerAuthenticated(request)) {
      return jsonResponse({ error: 'Owner sign-in is required.' }, 401);
    }
    const state = await getFullState();
    return jsonResponse({
      ...state,
      ownerAuthenticated: true
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load owner dashboard data.' }, err.statusCode || 500);
  }
}
