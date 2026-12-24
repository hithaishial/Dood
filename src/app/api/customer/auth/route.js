import { jsonResponse, readJsonBody } from '@/lib/server/http';
import {
  normalizePhone,
  validateCustomerFields,
  getCustomerById,
  findCustomerByPhone,
  createCustomerViaOtp,
  updateCustomerProfile,
  getActiveStaffRoleByPhone
} from '@/lib/server/store';
import {
  OTP_RESEND_COOLDOWN_MS,
  getAuthenticatedCustomerId,
  createCustomerSessionToken,
  buildCustomerSessionCookie,
  buildClearCustomerCookie,
  createSessionToken,
  buildSessionCookie,
  createAdminSessionToken,
  buildAdminSessionCookie,
  generateOtpCode,
  createOtpChallengeToken,
  getOtpChallengeFromReq,
  verifyOtpCode,
  buildOtpChallengeCookie,
  buildClearOtpChallengeCookie,
  buildClearOtherRoleCookies,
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
      // Fail closed in production when no real SMS provider (Twilio/MSG91) is configured.
      if (!isSmsProviderConfigured() && process.env.NODE_ENV === 'production') {
        return jsonResponse(
          { error: 'SMS OTP verification is not configured on the server yet. Please try again later.' },
          503
        );
      }

      const mode = body.mode === 'signup' ? 'signup' : 'signin';
      const cleanPhone = normalizePhone(body.phone);
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        return jsonResponse({ error: 'Please enter a valid 10-digit phone number.' }, 400);
      }

      // Never query staff_accounts or reveal role/registration status before OTP verification.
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
          {
            ok: true,
            phone: cleanPhone,
            mode,
            expiresInSeconds: 300,
            delivery: smsResult.channel,
            demoMode: false
          },
          200,
          [buildOtpChallengeCookie(challengeToken)]
        );
      }

      // Demo OTP is strictly restricted to non-production local development.
      return jsonResponse(
        {
          ok: true,
          phone: cleanPhone,
          mode,
          expiresInSeconds: 300,
          delivery: 'demo_otp',
          demoMode: true,
          demoOtp: otp
        },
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

      // Role is assigned strictly server-side from the verified phone number.
      // Any role value supplied by the client is ignored.
      const verifiedPhone = normalizePhone(challenge.phone);
      const staffRecord = await getActiveStaffRoleByPhone(verifiedPhone);

      if (staffRecord && staffRecord.role === 'admin') {
        const adminToken = createAdminSessionToken();
        return jsonResponse(
          { role: 'admin', redirectTo: '/admin' },
          200,
          [
            buildAdminSessionCookie(adminToken),
            buildClearOtpChallengeCookie(),
            ...buildClearOtherRoleCookies('admin')
          ]
        );
      }

      if (staffRecord && staffRecord.role === 'owner') {
        const ownerToken = createSessionToken();
        return jsonResponse(
          { role: 'owner', redirectTo: '/owner' },
          200,
          [
            buildSessionCookie(ownerToken),
            buildClearOtpChallengeCookie(),
            ...buildClearOtherRoleCookies('owner')
          ]
        );
      }

      // Any other verified phone number receives a customer session only.
      let customer = await findCustomerByPhone(verifiedPhone);
      if (challenge.mode === 'signup') {
        if (customer) {
          const sessionToken = createCustomerSessionToken(customer.id);
          return jsonResponse(
            { role: 'customer', redirectTo: '/customer', customer },
            200,
            [
              buildCustomerSessionCookie(sessionToken),
              buildClearOtpChallengeCookie(),
              ...buildClearOtherRoleCookies('customer')
            ]
          );
        }
        customer = await createCustomerViaOtp({
          name: challenge.name,
          email: challenge.email,
          phone: verifiedPhone
        });
      } else if (!customer) {
        return jsonResponse(
          { error: 'No customer account found for this phone number. Please create an account.' },
          404,
          [buildClearOtpChallengeCookie()]
        );
      }

      const sessionToken = createCustomerSessionToken(customer.id);
      return jsonResponse(
        { role: 'customer', redirectTo: '/customer', customer },
        challenge.mode === 'signup' ? 201 : 200,
        [
          buildCustomerSessionCookie(sessionToken),
          buildClearOtpChallengeCookie(),
          ...buildClearOtherRoleCookies('customer')
        ]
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
