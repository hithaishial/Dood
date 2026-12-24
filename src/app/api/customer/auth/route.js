import {
  buildClearAllAuthCookies,
  getAuthenticatedCustomerId
} from '@/lib/server/auth';
import { jsonResponse, readJsonBody } from '@/lib/server/http';
import { getCustomerById, updateCustomerProfile } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    if (!customerId) {
      return jsonResponse({ authenticated: false, customer: null }, 200);
    }
    const customer = await getCustomerById(customerId);
    if (!customer) {
      return jsonResponse({ authenticated: false, customer: null }, 200, buildClearAllAuthCookies());
    }
    return jsonResponse({ authenticated: true, customer }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not check session.' }, err.statusCode || 500);
  }
}

export async function PATCH(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    if (!customerId) {
      return jsonResponse({ error: 'Please sign in with Google first.' }, 401);
    }
    const body = await readJsonBody(request);
    // Verified Google email is never accepted/overwritten from client input.
    const customer = await updateCustomerProfile({
      customerId,
      name: body?.name,
      phone: body?.phone
    });
    return jsonResponse({ customer }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update profile.' }, err.statusCode || 500);
  }
}

export async function DELETE() {
  return jsonResponse({ ok: true }, 200, buildClearAllAuthCookies());
}
