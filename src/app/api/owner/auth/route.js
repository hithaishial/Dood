import { buildClearAllAuthCookies, getOwnerSession } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const session = getOwnerSession(request);
  return jsonResponse({
    authenticated: Boolean(session),
    email: session?.email || null
  });
}

export async function DELETE() {
  return jsonResponse({ ok: true }, 200, buildClearAllAuthCookies());
}
