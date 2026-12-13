// Server-side owner session helper using HMAC-SHA256 signed HttpOnly cookies.
// Never expose OWNER_PASSCODE or SESSION_SECRET in frontend code.

const crypto = require('crypto');

const COOKIE_NAME = 'campusbite_owner_session';
const SESSION_MAX_AGE_SEC = 60 * 60 * 12; // 12 hours

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  // Safe fallback ONLY for local non-production runs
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

function createSessionToken() {
  const payload = {
    role: 'owner',
    exp: Date.now() + SESSION_MAX_AGE_SEC * 1000
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

function parseCookies(req) {
  const header = req.headers && req.headers.cookie ? req.headers.cookie : '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      cookies[k] = decodeURIComponent(v);
    }
  });
  return cookies;
}

function isOwnerAuthenticated(req) {
  try {
    const cookies = parseCookies(req);
    const token = cookies[COOKIE_NAME];
    if (!token || !token.includes('.')) return false;
    const [payloadB64, sig] = token.split('.');
    const expectedSig = signPayload(payloadB64);
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length) return false;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.role !== 'owner' || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function verifyPasscode(input) {
  if (typeof input !== 'string') return false;
  const expected = getOwnerPasscode();
  const a = Buffer.from(input.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function buildSessionCookie(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SEC}${secure}`;
}

function buildClearCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

module.exports = {
  isOwnerAuthenticated,
  verifyPasscode,
  createSessionToken,
  buildSessionCookie,
  buildClearCookie
};
