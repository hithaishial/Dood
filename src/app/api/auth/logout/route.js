import { buildClearAllAuthCookies } from '@/lib/server/auth';
import { jsonResponse } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function POST() {
  return jsonResponse({ ok: true }, 200, buildClearAllAuthCookies());
}
