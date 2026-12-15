const { sendJson, readJsonBody } = require('./_lib/http');
const { createOrder, updateOrder, getCustomerById } = require('./_lib/store');
const { isOwnerAuthenticated, getAuthenticatedCustomerId } = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      const customerId = getAuthenticatedCustomerId(req);
      const customerProfile = customerId ? await getCustomerById(customerId) : null;
      if (!customerProfile) {
        return sendJson(res, 401, { error: 'Please log in to place an order.' });
      }

      const body = await readJsonBody(req);
      const { order, deduplicated } = await createOrder({
        customerId: customerProfile.id,
        customerName: customerProfile.name,
        customerPhone: customerProfile.phone,
        diningMode: body.diningMode,
        items: body.items,
        paymentMethod: body.paymentMethod,
        clientRequestId: body.clientRequestId
      });
      return sendJson(res, deduplicated ? 200 : 201, { order, deduplicated });
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const order = await updateOrder({
        orderId: body.orderId,
        action: body.action,
        items: body.items,
        isOwner: isOwnerAuthenticated(req)
      });
      return sendJson(res, 200, { order });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Could not process order.' });
  }
};
