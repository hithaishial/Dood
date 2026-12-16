const { sendJson, readJsonBody } = require('./_lib/http');
const {
  normalizePhone,
  validateCustomerFields,
  getCustomerById,
  findCustomerByPhone,
  createCustomerViaOtp,
  updateCustomerProfile
} = require('./_lib/store');
const {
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
} = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const customerId = getAuthenticatedCustomerId(req);
      const customer = customerId ? await getCustomerById(customerId) : null;
      return sendJson(res, 200, {
        customer,
        otpConfigured: isSmsProviderConfigured()
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = body.action;

      if (action === 'send_otp') {
        const mode = body.mode === 'signup' ? 'signup' : 'signin';
        const cleanPhone = normalizePhone(body.phone);
        if (cleanPhone.length < 10 || cleanPhone.length > 15) {
          return sendJson(res, 400, { error: 'Please enter a valid 10-digit phone number.' });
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
            return sendJson(res, 409, { error: 'This phone number is already registered. Please sign in with OTP.' });
          }
        } else {
          const existing = await findCustomerByPhone(cleanPhone);
          if (!existing) {
            return sendJson(res, 404, { error: 'No account found for this phone number. Please create an account first.' });
          }
        }

        const prevChallenge = getOtpChallengeFromReq(req);
        if (
          prevChallenge &&
          prevChallenge.phone === cleanPhone &&
          typeof prevChallenge.issuedAt === 'number' &&
          Date.now() - prevChallenge.issuedAt < OTP_RESEND_COOLDOWN_MS
        ) {
          const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - prevChallenge.issuedAt)) / 1000);
          return sendJson(res, 429, { error: `Please wait ${waitSec}s before requesting another OTP.` });
        }

        const otp = generateOtpCode();
        const challengeToken = createOtpChallengeToken({
          phone: cleanPhone,
          mode,
          name: cleanName,
          email: cleanEmail,
          otp
        });

        // If a real SMS provider (Twilio or MSG91) is configured, send real SMS and never expose OTP.
        if (isSmsProviderConfigured()) {
          const smsResult = await sendSmsOtp({ phone: cleanPhone, otp });
          return sendJson(
            res,
            200,
            {
              ok: true,
              phone: cleanPhone,
              mode,
              expiresInSeconds: 300,
              delivery: smsResult.channel,
              demoMode: false
            },
            {
              'Set-Cookie': buildOtpChallengeCookie(challengeToken)
            }
          );
        }

        // Temporary Demo OTP fallback when no SMS provider is configured yet.
        return sendJson(
          res,
          200,
          {
            ok: true,
            phone: cleanPhone,
            mode,
            expiresInSeconds: 300,
            delivery: 'demo_otp',
            demoMode: true,
            demoOtp: otp
          },
          {
            'Set-Cookie': buildOtpChallengeCookie(challengeToken)
          }
        );
      }

      if (action === 'verify_otp') {
        const cleanPhone = normalizePhone(body.phone);
        const challenge = getOtpChallengeFromReq(req);
        if (!challenge) {
          return sendJson(res, 400, { error: 'Your OTP has expired. Please request a new OTP.' });
        }
        if (!verifyOtpCode(cleanPhone, body.otp, challenge)) {
          return sendJson(res, 401, { error: 'Incorrect OTP. Please check the 6-digit code and try again.' });
        }

        const customer = challenge.mode === 'signup'
          ? await createCustomerViaOtp({
              name: challenge.name,
              email: challenge.email,
              phone: challenge.phone
            })
          : await findCustomerByPhone(challenge.phone);

        if (!customer) {
          return sendJson(res, 404, { error: 'Account not found. Please create an account first.' });
        }

        const sessionToken = createCustomerSessionToken(customer.id);
        return sendJson(
          res,
          challenge.mode === 'signup' ? 201 : 200,
          { customer },
          {
            'Set-Cookie': [
              buildCustomerSessionCookie(sessionToken),
              buildClearOtpChallengeCookie()
            ]
          }
        );
      }

      return sendJson(res, 400, { error: 'Unsupported authentication action.' });
    }

    if (req.method === 'PATCH') {
      const customerId = getAuthenticatedCustomerId(req);
      if (!customerId) {
        return sendJson(res, 401, { error: 'Please sign in to edit your profile.' });
      }
      const body = await readJsonBody(req);
      const customer = await updateCustomerProfile({
        customerId,
        name: body.name,
        email: body.email || '',
        phone: body.phone
      });
      return sendJson(res, 200, { customer });
    }

    if (req.method === 'DELETE') {
      return sendJson(res, 200, { customer: null }, {
        'Set-Cookie': [buildClearCustomerCookie(), buildClearOtpChallengeCookie()]
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Authentication failed.' });
  }
};
