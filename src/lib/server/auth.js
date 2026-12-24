// Server-only session & Supabase Google OAuth (PKCE) authentication helpers using Node built-in crypto.
// Never import this file from a 'use client' component.

import crypto from 'crypto';

const OWNER_COOKIE_NAME = 'restogo_owner_session';
const ADMIN_COOKIE_NAME = 'restogo_admin_session';
const CUSTOMER_COOKIE_NAME = 'restogo_customer_session';
const OAUTH_PKCE_COOKIE_NAME = 'dood_oauth_pkce';

const OWNER_SESSION_MAX_AGE_SEC = 60 * 60 * 12; // 12 hours
const ADMIN_SESSION_MAX_AGE_SEC = 60 * 60 * 12; // 12 hours
const CUSTOMER_SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 days
const OAUTH_PKCE_MAX_AGE_SEC = 60 * 10; // 10 minutes

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.NODE_ENV !== 'production') {
    return 'local-dev-only-session-secret-change-in-prod';
  }
  throw new Error('SESSION_SECRET environment variable must be configured in production (min 16 chars).');
}

function getCookieSecurityFlag() {
  return process.env.NODE_ENV === 'production' ? '; Secure' : '';
}

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

function createSignedToken(payload) {
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  if (typeof payload.exp !== 'number' || Date.now() > payload.exp) return null;
  return payload;
}

function parseCookies(request) {
  const header = request.headers.get('cookie') || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        cookies[k] = decodeURIComponent(v);
      } catch {
        cookies[k] = v;
      }
    }
  });
  return cookies;
}

// --- Email-Based Role Assignment (Server-Only Allowlist) ---
export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function getRoleForEmail(email) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) return 'customer';

  const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  const ownerEmail = normalizeEmail(process.env.OWNER_EMAIL);

  if (adminEmail && cleanEmail === adminEmail) return 'admin';
  if (ownerEmail && cleanEmail === ownerEmail) return 'owner';
  return 'customer';
}

// --- Supabase Auth Google OAuth (PKCE) Helpers ---
export function isGoogleAuthConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

export function getAppOrigin(request) {
  if (process.env.APP_URL && process.env.APP_URL.trim()) {
    return process.env.APP_URL.trim().replace(/\/+$/, '');
  }
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto');
  if (forwardedHost) {
    const proto = forwardedProto ? forwardedProto.split(',')[0].trim() : 'https';
    return `${proto}://${forwardedHost.split(',')[0].trim()}`;
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export function sanitizeReturnErrorPath(rawPath) {
  if (rawPath === '/owner' || rawPath === '/admin' || rawPath === '/customer') {
    return rawPath;
  }
  return '/customer';
}

export function buildGoogleOAuthStart(request, rawErrorPath) {
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  if (!supabaseUrl || !process.env.SUPABASE_ANON_KEY) {
    throw Object.assign(
      new Error('Google sign-in is not configured on the server yet.'),
      { statusCode: 503 }
    );
  }

  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');

  const origin = getAppOrigin(request);
  const callbackUrl = `${origin}/api/auth/callback`;
  const errorPath = sanitizeReturnErrorPath(rawErrorPath);

  const authorizeUrl = new URL(`${supabaseUrl}/auth/v1/authorize`);
  authorizeUrl.searchParams.set('provider', 'google');
  authorizeUrl.searchParams.set('redirect_to', callbackUrl);
  authorizeUrl.searchParams.set('code_challenge', codeChallenge);
  authorizeUrl.searchParams.set('code_challenge_method', 'S256');
  authorizeUrl.searchParams.set('prompt', 'select_account');

  const pkceToken = createSignedToken({
    purpose: 'oauth_pkce',
    codeVerifier,
    errorPath,
    exp: Date.now() + OAUTH_PKCE_MAX_AGE_SEC * 1000
  });

  return {
    authorizeUrl: authorizeUrl.toString(),
    pkceCookie: buildOAuthPkceCookie(pkceToken),
    errorPath
  };
}

export function getOAuthPkceFromRequest(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[OAUTH_PKCE_COOKIE_NAME]);
    if (!payload || payload.purpose !== 'oauth_pkce' || !payload.codeVerifier) return null;
    return payload;
  } catch {
    return null;
  }
}

export function buildOAuthPkceCookie(token) {
  return `${OAUTH_PKCE_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${OAUTH_PKCE_MAX_AGE_SEC}${getCookieSecurityFlag()}`;
}

export function buildClearOAuthPkceCookie() {
  return `${OAUTH_PKCE_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${getCookieSecurityFlag()}`;
}

export async function exchangePkceCodeAndGetUser({ code, codeVerifier }) {
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  if (!supabaseUrl || !anonKey) {
    throw Object.assign(new Error('Supabase Auth is not configured on the server.'), { statusCode: 503 });
  }

  const tokenRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=pkce`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      auth_code: String(code),
      code_verifier: String(codeVerifier)
    }),
    cache: 'no-store'
  });

  const tokenData = await tokenRes.json().catch(() => null);
  if (!tokenRes.ok || !tokenData || !tokenData.access_token) {
    throw Object.assign(
      new Error((tokenData && (tokenData.error_description || tokenData.msg || tokenData.error)) || 'OAuth code exchange failed.'),
      { statusCode: 401 }
    );
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${tokenData.access_token}`
    },
    cache: 'no-store'
  });

  const userData = await userRes.json().catch(() => null);
  if (!userRes.ok || !userData || !userData.id) {
    throw Object.assign(new Error('Could not verify your Google account with Supabase Auth.'), { statusCode: 401 });
  }

  const email = normalizeEmail(userData.email);
  const emailVerified = Boolean(
    userData.email_confirmed_at ||
    userData.confirmed_at ||
    (userData.user_metadata && userData.user_metadata.email_verified === true)
  );
  if (!email || !emailVerified) {
    throw Object.assign(new Error('A verified Google email address is required to sign in.'), { statusCode: 403 });
  }

  const fullName = String(
    (userData.user_metadata && (userData.user_metadata.full_name || userData.user_metadata.name)) || ''
  ).trim();

  return {
    authUserId: String(userData.id),
    email,
    name: fullName
  };
}

// --- Owner Session ---
export function createSessionToken({ authUserId = '', email = '' } = {}) {
  return createSignedToken({
    role: 'owner',
    sub: authUserId,
    email: normalizeEmail(email),
    exp: Date.now() + OWNER_SESSION_MAX_AGE_SEC * 1000
  });
}

export function getOwnerSession(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[OWNER_COOKIE_NAME]);
    if (!payload || payload.role !== 'owner') return null;
    if (payload.email && getRoleForEmail(payload.email) !== 'owner') return null;
    return payload;
  } catch {
    return null;
  }
}

export function isOwnerAuthenticated(request) {
  return Boolean(getOwnerSession(request));
}

export function buildSessionCookie(token) {
  return `${OWNER_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${OWNER_SESSION_MAX_AGE_SEC}${getCookieSecurityFlag()}`;
}

export function buildClearCookie() {
  return `${OWNER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${getCookieSecurityFlag()}`;
}

// --- Admin Session ---
export function createAdminSessionToken({ authUserId = '', email = '' } = {}) {
  return createSignedToken({
    role: 'admin',
    sub: authUserId,
    email: normalizeEmail(email),
    exp: Date.now() + ADMIN_SESSION_MAX_AGE_SEC * 1000
  });
}

export function getAdminSession(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[ADMIN_COOKIE_NAME]);
    if (!payload || payload.role !== 'admin') return null;
    if (payload.email && getRoleForEmail(payload.email) !== 'admin') return null;
    return payload;
  } catch {
    return null;
  }
}

export function isAdminAuthenticated(request) {
  return Boolean(getAdminSession(request));
}

export function buildAdminSessionCookie(token) {
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ADMIN_SESSION_MAX_AGE_SEC}${getCookieSecurityFlag()}`;
}

export function buildClearAdminCookie() {
  return `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${getCookieSecurityFlag()}`;
}

// --- Customer Session ---
export function createCustomerSessionToken(customerId, { authUserId = '', email = '' } = {}) {
  return createSignedToken({
    role: 'customer',
    sub: customerId,
    authUserId: String(authUserId || ''),
    email: normalizeEmail(email),
    exp: Date.now() + CUSTOMER_SESSION_MAX_AGE_SEC * 1000
  });
}

export function getCustomerSession(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[CUSTOMER_COOKIE_NAME]);
    if (!payload || payload.role !== 'customer' || !payload.sub) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getAuthenticatedCustomerId(request) {
  const session = getCustomerSession(request);
  return session ? String(session.sub) : null;
}

export function buildCustomerSessionCookie(token) {
  return `${CUSTOMER_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${CUSTOMER_SESSION_MAX_AGE_SEC}${getCookieSecurityFlag()}`;
}

export function buildClearCustomerCookie() {
  return `${CUSTOMER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${getCookieSecurityFlag()}`;
}

// --- Server Component & Role Isolation Helpers ---
export function getSessionRoleFromCookieStore(cookieStore) {
  if (!cookieStore) return null;
  try {
    const adminCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const adminPayload = verifySignedToken(adminCookie);
    if (adminPayload && adminPayload.role === 'admin') {
      if (!adminPayload.email || getRoleForEmail(adminPayload.email) === 'admin') return 'admin';
    }
  } catch {}
  try {
    const ownerCookie = cookieStore.get(OWNER_COOKIE_NAME)?.value;
    const ownerPayload = verifySignedToken(ownerCookie);
    if (ownerPayload && ownerPayload.role === 'owner') {
      if (!ownerPayload.email || getRoleForEmail(ownerPayload.email) === 'owner') return 'owner';
    }
  } catch {}
  try {
    const custCookie = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
    const custPayload = verifySignedToken(custCookie);
    if (custPayload && custPayload.role === 'customer' && custPayload.sub) return 'customer';
  } catch {}
  return null;
}

export function buildClearOtherRoleCookies(keepRole) {
  const cookies = [buildClearOAuthPkceCookie()];
  if (keepRole !== 'customer') cookies.push(buildClearCustomerCookie());
  if (keepRole !== 'owner') cookies.push(buildClearCookie());
  if (keepRole !== 'admin') cookies.push(buildClearAdminCookie());
  return cookies;
}

export function buildClearAllAuthCookies() {
  return [
    buildClearCustomerCookie(),
    buildClearCookie(),
    buildClearAdminCookie(),
    buildClearOAuthPkceCookie()
  ];
}
