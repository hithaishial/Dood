const { sendJson, readJsonBody } = require('./_lib/http');
const {
  getCustomerById,
  loginOrCreateCustomer,
  updateCustomerProfile
} = require('./_lib/store');
const {
  getAuthenticatedCustomerId,
  createCustomerSessionToken,
  buildCustomerSessionCookie,
  buildClearCustomerCookie
} = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const customerId = getAuthenticatedCustomerId(req);
      const customer = customerId ? await getCustomerById(customerId) : null;
      return sendJson(res, 200, { customer });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const { customer, created } = await loginOrCreateCustomer({
        name: body.name,
        phone: body.phone,
        email: body.email || ''
      });
      const sessionToken = createCustomerSessionToken(customer.id);
      return sendJson(res, created ? 201 : 200, { customer }, {
        'Set-Cookie': buildCustomerSessionCookie(sessionToken)
      });
    }

    if (req.method === 'PATCH') {
      const customerId = getAuthenticatedCustomerId(req);
      if (!customerId) {
        return sendJson(res, 401, { error: 'Please log in to edit your profile.' });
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
        'Set-Cookie': buildClearCustomerCookie()
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Log in failed.' });
  }
};
