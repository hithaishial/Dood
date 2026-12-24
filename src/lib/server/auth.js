// Server-only session & phone-OTP authentication helpers using Node built-in crypto.
// Never import this file from a 'use client' component.

import crypto from 'crypto';

const OWNER_COOKIE_NAME = 'restogo_owner_session';
const ADMIN_COOKIE_NAME = 'restogo_admin_session';
const CUSTOMER_COOKIE_NAME = 'restogo_customer_session';
const OTP_CHALLENGE_COOKIE_NAME = 'restogo_otp_challenge';
const OWNER_SESSION_MAX_AGE_SEC = 60 * 60 * 12; // 12 hours
const ADMIN_SESSION_MAX_AGE_SEC = 60 * 60 * 12; // 12 hours
const CUSTOMER_SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 days
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.NODE_ENV !== 'production') {
    return 'local-dev-only-session-secret-change-in-prod';
  }
  throw new Error('SESSION_SECRET environment variable must be configured in production (min 16 chars).');
}

function getOwnerPasscode() {
  if (process.env.OWNER_PASSCODE && process.env.OWNER_PASSCODE.trim().length > 0) {
    return process.env.OWNER_PASSCODE.trim();
  }
  if (process.env.NODE_ENV !== 'production') {
    return '1234';
  }
  throw new Error('OWNER_PASSCODE environment variable must be configured in production.');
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

// --- Owner Session ---
export function createSessionToken() {
  return createSignedToken({
    role: 'owner',
    exp: Date.now() + OWNER_SESSION_MAX_AGE_SEC * 1000
  });
}

export function isOwnerAuthenticated(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[OWNER_COOKIE_NAME]);
    return Boolean(payload && payload.role === 'owner');
  } catch {
    return false;
  }
}

export function verifyPasscode(input) {
  if (typeof input !== 'string') return false;
  const expected = getOwnerPasscode();
  const a = Buffer.from(input.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildSessionCookie(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${OWNER_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${OWNER_SESSION_MAX_AGE_SEC}${secure}`;
}

export function buildClearCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${OWNER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}


function getAdminPasscode() {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    return process.env.ADMIN_PASSCODE.trim();
  }
  if (process.env.NODE_ENV !== 'production') {
    return 'admin1234';
  }
  throw new Error('ADMIN_PASSCODE environment variable must be configured in production.');
}

// --- Admin Session ---
export function createAdminSessionToken() {
  return createSignedToken({
    role: 'admin',
    exp: Date.now() + ADMIN_SESSION_MAX_AGE_SEC * 1000
  });
}

export function isAdminAuthenticated(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[ADMIN_COOKIE_NAME]);
    return Boolean(payload && payload.role === 'admin');
  } catch {
    return false;
  }
}

export function verifyAdminPasscode(input) {
  if (typeof input !== 'string') return false;
  const expected = getAdminPasscode();
  const a = Buffer.from(input.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildAdminSessionCookie(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ADMIN_SESSION_MAX_AGE_SEC}${secure}`;
}

export function buildClearAdminCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

// --- Customer Session ---
export function createCustomerSessionToken(customerId) {
  return createSignedToken({
    role: 'customer',
    sub: customerId,
    exp: Date.now() + CUSTOMER_SESSION_MAX_AGE_SEC * 1000
  });
}

export function getAuthenticatedCustomerId(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[CUSTOMER_COOKIE_NAME]);
    if (!payload || payload.role !== 'customer' || !payload.sub) return null;
    return String(payload.sub);
  } catch {
    return null;
  }
}

export function buildCustomerSessionCookie(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${CUSTOMER_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${CUSTOMER_SESSION_MAX_AGE_SEC}${secure}`;
}

export function buildClearCustomerCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${CUSTOMER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

// --- Phone OTP Challenge (Salted HMAC-SHA256) ---
export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(phone, otp, salt) {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${salt}:${phone}:${otp}`)
    .digest('hex');
}

export function createOtpChallengeToken({ phone, mode, name, email, otp }) {
  const salt = crypto.randomBytes(12).toString('hex');
  return createSignedToken({
    purpose: 'customer_otp',
    phone,
    mode,
    name: name || '',
    email: email || '',
    salt,
    otpHash: hashOtp(phone, otp, salt),
    issuedAt: Date.now(),
    exp: Date.now() + OTP_EXPIRY_MS
  });
}

export function getOtpChallengeFromReq(request) {
  try {
    const cookies = parseCookies(request);
    const payload = verifySignedToken(cookies[OTP_CHALLENGE_COOKIE_NAME]);
    if (!payload || payload.purpose !== 'customer_otp') return null;
    return payload;
  } catch {
    return null;
  }
}

export function verifyOtpCode(phone, otp, challengePayload) {
  if (!challengePayload || !challengePayload.otpHash || !challengePayload.salt) return false;
  if (challengePayload.phone !== phone) return false;
  const cleanOtp = String(otp || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanOtp)) return false;
  const actualBuf = Buffer.from(hashOtp(phone, cleanOtp, challengePayload.salt), 'hex');
  const expectedBuf = Buffer.from(challengePayload.otpHash, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function buildOtpChallengeCookie(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const maxAge = Math.floor(OTP_EXPIRY_MS / 1000);
  return `${OTP_CHALLENGE_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function buildClearOtpChallengeCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${OTP_CHALLENGE_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function isSmsProviderConfigured() {
  return Boolean(
    (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) ||
    (process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID)
  );
}

export async function sendSmsOtp({ phone, otp }) {
  const toE164 = phone.startsWith('+') ? phone : `+91${phone}`;

  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
    const body = new URLSearchParams({
      To: toE164,
      From: process.env.TWILIO_FROM_NUMBER,
      Body: `Your Dood verification code is ${otp}. Valid for 5 minutes.`
    });
    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body.toString()
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw Object.assign(new Error(`SMS delivery failed (${resp.status}). ${errText}`.trim()), { statusCode: 502 });
    }
    return { delivered: true, channel: 'twilio_sms' };
  }

  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    const mobile = toE164.replace(/^\+/, '');
    const resp = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: process.env.MSG91_AUTH_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        template_id: process.env.MSG91_TEMPLATE_ID,
        mobile,
        otp
      })
    });
    if (!resp.ok) {
      throw Object.assign(new Error(`MSG91 SMS delivery failed (${resp.status}).`), { statusCode: 502 });
    }
    return { delivered: true, channel: 'msg91_sms' };
  }

  throw Object.assign(
    new Error('SMS OTP provider is not configured on the server.'),
    { statusCode: 503 }
  );
}

// --- Server Component & Role Isolation Helpers ---
export function getSessionRoleFromCookieStore(cookieStore) {
  if (!cookieStore) return null;
  try {
    const adminCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const adminPayload = verifySignedToken(adminCookie);
    if (adminPayload && adminPayload.role === 'admin') return 'admin';
  } catch {}
  try {
    const ownerCookie = cookieStore.get(OWNER_COOKIE_NAME)?.value;
    const ownerPayload = verifySignedToken(ownerCookie);
    if (ownerPayload && ownerPayload.role === 'owner') return 'owner';
  } catch {}
  try {
    const custCookie = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
    const custPayload = verifySignedToken(custCookie);
    if (custPayload && custPayload.role === 'customer' && custPayload.sub) return 'customer';
  } catch {}
  return null;
}

export function buildClearOtherRoleCookies(keepRole) {
  const cookies = [];
  if (keepRole !== 'customer') cookies.push(buildClearCustomerCookie());
  if (keepRole !== 'owner') cookies.push(buildClearCookie());
  if (keepRole !== 'admin') cookies.push(buildClearAdminCookie());
  return cookies;
}
