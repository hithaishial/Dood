import { isOwnerAuthenticated } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';
import { resetDemoData } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!isOwnerAuthenticated(request)) {
    return jsonResponse({ error: 'Owner sign-in is required.' }, 401);
  }
  try {
    const state = await resetDemoData();
    return jsonResponse(state, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not reset demo data.' }, err.statusCode || 500);
  }
}
