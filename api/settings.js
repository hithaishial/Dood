const { sendJson, readJsonBody } = require('./_lib/http');
const { updateSettings } = require('./_lib/store');
const { isOwnerAuthenticated } = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'PATCH') {
      return sendJson(res, 405, { error: 'Method not allowed' });
    }
    if (!isOwnerAuthenticated(req)) {
      return sendJson(res, 401, { error: 'Owner sign-in is required to pause or resume orders.' });
    }
    const body = await readJsonBody(req);
    const settings = await updateSettings({ accepting_orders: body.accepting_orders });
    return sendJson(res, 200, { settings });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Could not update settings.' });
  }
};
