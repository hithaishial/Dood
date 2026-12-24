import { jsonResponse, readJsonBody } from '@/lib/server/http';
import {
  isOwnerAuthenticated,
  verifyPasscode,
  createSessionToken,
  buildSessionCookie,
  buildClearCookie,
  buildClearOtherRoleCookies
} from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  return jsonResponse({ ownerAuthenticated: isOwnerAuthenticated(request) });
}

export async function POST(request) {
  try {
    const body = await readJsonBody(request);
    if (!verifyPasscode(body.passcode)) {
      return jsonResponse({ error: 'Incorrect owner passcode. Please try again.' }, 401);
    }
    const token = createSessionToken();
    return jsonResponse(
      { ownerAuthenticated: true, message: 'Signed in to Owner Dashboard.' },
      200,
      [buildSessionCookie(token), ...buildClearOtherRoleCookies('owner')]
    );
  } catch (err) {
    return jsonResponse({ error: err.message || 'Authentication error.' }, err.statusCode || 500);
  }
}

export async function DELETE() {
  return jsonResponse(
    { ownerAuthenticated: false, message: 'Signed out of Owner Dashboard.' },
    200,
    [buildClearCookie,
  buildClearOtherRoleCookies()]
  );
}
