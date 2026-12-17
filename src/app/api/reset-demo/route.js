import { jsonResponse } from '@/lib/server/http';
import { resetDemoData } from '@/lib/server/store';
import { isOwnerAuthenticated } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    if (!isOwnerAuthenticated(request)) {
      return jsonResponse({ error: 'Owner sign-in is required to reset starter data.' }, 401);
    }
    const state = await resetDemoData();
    return jsonResponse({
      ...state,
      ownerAuthenticated: true,
      message: 'Data has been reset to the starter menu and sample orders.'
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not reset data.' }, err.statusCode || 500);
  }
}
