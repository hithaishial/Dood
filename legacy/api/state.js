const { sendJson } = require('./_lib/http');
const { getFullState, getCustomerById } = require('./_lib/store');
const { isOwnerAuthenticated, getAuthenticatedCustomerId, isSmsProviderConfigured } = require('./_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  try {
    const state = await getFullState();
    const ownerAuthenticated = isOwnerAuthenticated(req);
    const customerId = getAuthenticatedCustomerId(req);
    const customer = customerId ? await getCustomerById(customerId) : null;

    // Privacy: Never expose other customers' phone numbers or private fields to non-owners.
    // Owner sees customer_name and customer_phone only (never emails or password hashes).
    const safeOrders = state.orders.map((o) => {
      if (ownerAuthenticated) {
        return o;
      }
      if (customer && o.customer_id && o.customer_id === customer.id) {
        return o;
      }
      const { customer_phone, ...publicOrder } = o;
      return publicOrder;
    });

    return sendJson(res, 200, {
      ...state,
      orders: safeOrders,
      ownerAuthenticated,
      customer,
      otpConfigured: isSmsProviderConfigured()
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Could not load canteen data.' });
  }
};
