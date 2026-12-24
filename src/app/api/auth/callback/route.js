import { NextResponse } from 'next/server';
import {
  buildAdminSessionCookie,
  buildClearOAuthPkceCookie,
  buildClearOtherRoleCookies,
  buildCustomerSessionCookie,
  buildSessionCookie,
  createAdminSessionToken,
  createCustomerSessionToken,
  createSessionToken,
  exchangePkceCodeAndGetUser,
  getAppOrigin,
  getOAuthPkceFromRequest,
  getRoleForEmail
} from '@/lib/server/auth';
import { upsertCustomerFromGoogleAuth } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

function redirectWithCookies(url, cookies = []) {
  const res = NextResponse.redirect(url);
  res.headers.set('Cache-Control', 'no-store');
  for (const c of cookies) {
    if (c) res.headers.append('Set-Cookie', c);
  }
  return res;
}

export async function GET(request) {
  const origin = getAppOrigin(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const oauthError = searchParams.get('error');

  const pkce = getOAuthPkceFromRequest(request);
  const errorPath = pkce?.errorPath || '/customer';

  if (oauthError) {
    const failUrl = new URL(errorPath, origin);
    failUrl.searchParams.set('auth_error', oauthError === 'access_denied' ? 'cancelled' : 'oauth_failed');
    return redirectWithCookies(failUrl, [buildClearOAuthPkceCookie()]);
  }

  if (!code || !pkce || !pkce.codeVerifier) {
    const failUrl = new URL(errorPath, origin);
    failUrl.searchParams.set('auth_error', 'session_expired');
    return redirectWithCookies(failUrl, [buildClearOAuthPkceCookie()]);
  }

  try {
    const verifiedUser = await exchangePkceCodeAndGetUser({
      code,
      codeVerifier: pkce.codeVerifier
    });

    // Server-side role assignment strictly from verified Google email allowlist
    const role = getRoleForEmail(verifiedUser.email);

    if (role === 'admin') {
      const token = createAdminSessionToken({
        authUserId: verifiedUser.authUserId,
        email: verifiedUser.email
      });
      return redirectWithCookies(new URL('/admin', origin), [
        buildAdminSessionCookie(token),
        ...buildClearOtherRoleCookies('admin')
      ]);
    }

    if (role === 'owner') {
      const token = createSessionToken({
        authUserId: verifiedUser.authUserId,
        email: verifiedUser.email
      });
      return redirectWithCookies(new URL('/owner', origin), [
        buildSessionCookie(token),
        ...buildClearOtherRoleCookies('owner')
      ]);
    }

    // Customer: link or create profile by stable Supabase Auth user ID
    const customer = await upsertCustomerFromGoogleAuth({
      authUserId: verifiedUser.authUserId,
      email: verifiedUser.email,
      name: verifiedUser.name
    });
    const token = createCustomerSessionToken(customer.id, {
      authUserId: verifiedUser.authUserId,
      email: verifiedUser.email
    });

    return redirectWithCookies(new URL('/customer', origin), [
      buildCustomerSessionCookie(token),
      ...buildClearOtherRoleCookies('customer')
    ]);
  } catch (err) {
    const failUrl = new URL(errorPath, origin);
    failUrl.searchParams.set('auth_error', err?.statusCode === 403 ? 'unverified_email' : 'oauth_failed');
    return redirectWithCookies(failUrl, [buildClearOAuthPkceCookie()]);
  }
}
