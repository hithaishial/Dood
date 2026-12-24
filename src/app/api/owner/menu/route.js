import { isOwnerAuthenticated } from '@/lib/server/auth';
import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { addMenuItem, updateMenuItem } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!isOwnerAuthenticated(request)) {
    return jsonResponse({ error: 'Owner sign-in is required.' }, 401);
  }
  try {
    const body = await readJsonBody(request);
    const item = await addMenuItem(body || {});
    return jsonResponse({ item }, 201);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not add menu item.' }, err.statusCode || 500);
  }
}

export async function PATCH(request) {
  if (!isOwnerAuthenticated(request)) {
    return jsonResponse({ error: 'Owner sign-in is required.' }, 401);
  }
  try {
    const body = await readJsonBody(request);
    const item = await updateMenuItem(body || {});
    return jsonResponse({ item }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update menu item.' }, err.statusCode || 500);
  }
}
