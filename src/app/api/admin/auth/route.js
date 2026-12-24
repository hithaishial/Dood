import { jsonResponse, readJsonBody } from '@/lib/server/http';
import {
  isAdminAuthenticated,
  verifyAdminPasscode,
  createAdminSessionToken,
  buildAdminSessionCookie,
  buildClearAdminCookie,
  buildClearOtherRoleCookies
} from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  return jsonResponse({ adminAuthenticated: isAdminAuthenticated(request) });
}

export async function POST(request) {
  try {
    const body = await readJsonBody(request);
    if (!verifyAdminPasscode(body.passcode)) {
      return jsonResponse({ error: 'Incorrect admin passcode. Please try again.' }, 401);
    }
    const token = createAdminSessionToken();
    return jsonResponse(
      { adminAuthenticated: true, message: 'Signed in to Admin Dashboard.' },
      200,
      [buildAdminSessionCookie(token), ...buildClearOtherRoleCookies('admin')]
    );
  } catch (err) {
    return jsonResponse({ error: err.message || 'Authentication error.' }, err.statusCode || 500);
  }
}

export async function DELETE() {
  return jsonResponse(
    { adminAuthenticated: false, message: 'Signed out of Admin Dashboard.' },
    200,
    [buildClearAdminCookie,
  buildClearOtherRoleCookies()]
  );
}
