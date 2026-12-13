const { sendJson } = require('./_lib/http');
const { getFullState } = require('./_lib/store');
const { isOwnerAuthenticated } = require('./_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  try {
    const state = await getFullState();
    const ownerAuthenticated = isOwnerAuthenticated(req);
    return sendJson(res, 200, {
      ...state,
      ownerAuthenticated
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Could not load canteen data.' });
  }
};
