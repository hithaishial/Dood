const { sendJson } = require('./_lib/http');
const { resetDemoData } = require('./_lib/store');
const { isOwnerAuthenticated } = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      return sendJson(res, 405, { error: 'Method not allowed' });
    }
    if (!isOwnerAuthenticated(req)) {
      return sendJson(res, 401, { error: 'Owner sign-in is required to reset demo data.' });
    }
    const state = await resetDemoData();
    return sendJson(res, 200, {
      ...state,
      ownerAuthenticated: true,
      message: 'Demo data has been reset to the starter menu and sample orders.'
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Could not reset demo data.' });
  }
};
