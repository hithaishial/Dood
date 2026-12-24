import { isOwnerAuthenticated } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';
import { getFullState } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!isOwnerAuthenticated(request)) {
    return jsonResponse({ error: 'Owner sign-in is required.' }, 401);
  }
  try {
    const state = await getFullState();
    return jsonResponse(state);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not load owner state.' }, err.statusCode || 500);
  }
}
