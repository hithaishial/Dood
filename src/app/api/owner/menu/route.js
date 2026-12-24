import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { addMenuItem, updateMenuItem } from '@/lib/server/store';
import { isOwnerAuthenticated } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    if (!isOwnerAuthenticated(request)) {
      return jsonResponse({ error: 'Owner sign-in is required to edit the menu.' }, 401);
    }
    const body = await readJsonBody(request);
    const item = await addMenuItem(body);
    return jsonResponse({ item }, 201);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update menu.' }, err.statusCode || 500);
  }
}

export async function PATCH(request) {
  try {
    if (!isOwnerAuthenticated(request)) {
      return jsonResponse({ error: 'Owner sign-in is required to edit the menu.' }, 401);
    }
    const body = await readJsonBody(request);
    const item = await updateMenuItem(body);
    return jsonResponse({ item });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update menu.' }, err.statusCode || 500);
  }
}
