import { buildClearAllAuthCookies, getAdminSession } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const session = getAdminSession(request);
  return jsonResponse({
    adminAuthenticated: Boolean(session),
    email: session?.email || null
  });
}

export async function DELETE() {
  return jsonResponse({ ok: true }, 200, buildClearAllAuthCookies());
}
