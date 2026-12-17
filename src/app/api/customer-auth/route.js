import { jsonResponse, readJsonBody } from '@/lib/server/http';
import {
  normalizePhone,
  validateCustomerFields,
  getCustomerById,
  findCustomerByPhone,
  createCustomerViaOtp,
  updateCustomerProfile
} from '@/lib/server/store';
import {
  OTP_RESEND_COOLDOWN_MS,
  getAuthenticatedCustomerId,
  createCustomerSessionToken,
  buildCustomerSessionCookie,
  buildClearCustomerCookie,
  generateOtpCode,
  createOtpChallengeToken,
  getOtpChallengeFromReq,
  verifyOtpCode,
  buildOtpChallengeCookie,
  buildClearOtpChallengeCookie,
  isSmsProviderConfigured,
  sendSmsOtp
} from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    const customer = customerId ? await getCustomerById(customerId) : null;
    return jsonResponse({ customer, otpConfigured: isSmsProviderConfigured() });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Authentication failed.' }, err.statusCode || 500);
  }
}

export async function POST(request) {
  try {
    const body = await readJsonBody(request);
    const action = body.action;

    if (action === 'send_otp') {
      const mode = body.mode === 'signup' ? 'signup' : 'signin';
      const cleanPhone = normalizePhone(body.phone);
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        return jsonResponse({ error: 'Please enter a valid 10-digit phone number.' }, 400);
      }

      let cleanName = '';
      let cleanEmail = '';
      if (mode === 'signup') {
        const validated = validateCustomerFields({
          name: body.name,
          email: body.email || '',
          phone: cleanPhone
        });
        cleanName = validated.cleanName;
        cleanEmail = validated.cleanEmail;

        const existing = await findCustomerByPhone(cleanPhone);
        if (existing) {
          return jsonResponse({ error: 'This phone number is already registered. Please sign in with OTP.' }, 409);
        }
      } else {
        const existing = await findCustomerByPhone(cleanPhone);
        if (!existing) {
          return jsonResponse({ error: 'No account found for this phone number. Please create an account first.' }, 404);
        }
      }

      const prevChallenge = getOtpChallengeFromReq(request);
      if (
        prevChallenge &&
        prevChallenge.phone === cleanPhone &&
        typeof prevChallenge.issuedAt === 'number' &&
        Date.now() - prevChallenge.issuedAt < OTP_RESEND_COOLDOWN_MS
      ) {
        const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - prevChallenge.issuedAt)) / 1000);
        return jsonResponse({ error: `Please wait ${waitSec}s before requesting another OTP.` }, 429);
      }

      const otp = generateOtpCode();
      const challengeToken = createOtpChallengeToken({
        phone: cleanPhone,
        mode,
        name: cleanName,
        email: cleanEmail,
        otp
      });

      if (isSmsProviderConfigured()) {
        const smsResult = await sendSmsOtp({ phone: cleanPhone, otp });
        return jsonResponse(
          { ok: true, phone: cleanPhone, mode, expiresInSeconds: 300, delivery: smsResult.channel, demoMode: false },
          200,
          [buildOtpChallengeCookie(challengeToken)]
        );
      }

      return jsonResponse(
        { ok: true, phone: cleanPhone, mode, expiresInSeconds: 300, delivery: 'demo_otp', demoMode: true, demoOtp: otp },
        200,
        [buildOtpChallengeCookie(challengeToken)]
      );
    }

    if (action === 'verify_otp') {
      const cleanPhone = normalizePhone(body.phone);
      const challenge = getOtpChallengeFromReq(request);
      if (!challenge) {
        return jsonResponse({ error: 'Your OTP has expired. Please request a new OTP.' }, 400);
      }
      if (!verifyOtpCode(cleanPhone, body.otp, challenge)) {
        return jsonResponse({ error: 'Incorrect OTP. Please check the 6-digit code and try again.' }, 401);
      }

      const customer = challenge.mode === 'signup'
        ? await createCustomerViaOtp({ name: challenge.name, email: challenge.email, phone: challenge.phone })
        : await findCustomerByPhone(challenge.phone);

      if (!customer) {
        return jsonResponse({ error: 'Account not found. Please create an account first.' }, 404);
      }

      const sessionToken = createCustomerSessionToken(customer.id);
      return jsonResponse(
        { customer },
        challenge.mode === 'signup' ? 201 : 200,
        [buildCustomerSessionCookie(sessionToken), buildClearOtpChallengeCookie()]
      );
    }

    return jsonResponse({ error: 'Unsupported authentication action.' }, 400);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Authentication failed.' }, err.statusCode || 500);
  }
}

export async function PATCH(request) {
  try {
    const customerId = getAuthenticatedCustomerId(request);
    if (!customerId) {
      return jsonResponse({ error: 'Please sign in to edit your profile.' }, 401);
    }
    const body = await readJsonBody(request);
    const customer = await updateCustomerProfile({
      customerId,
      name: body.name,
      email: body.email || '',
      phone: body.phone
    });
    return jsonResponse({ customer });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Could not update profile.' }, err.statusCode || 500);
  }
}

export async function DELETE() {
  return jsonResponse({ customer: null }, 200, [buildClearCustomerCookie(), buildClearOtpChallengeCookie()]);
}
