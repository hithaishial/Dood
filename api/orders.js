const { sendJson, readJsonBody } = require('./_lib/http');
const { createOrder, updateOrder } = require('./_lib/store');
const { isOwnerAuthenticated } = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const order = await createOrder({
        customerName: body.customerName,
        diningMode: body.diningMode,
        items: body.items,
        paymentMethod: body.paymentMethod
      });
      return sendJson(res, 201, { order });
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
