const { sendJson, readJsonBody } = require('./_lib/http');
const { addMenuItem, updateMenuItem } = require('./_lib/store');
const { isOwnerAuthenticated } = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (!isOwnerAuthenticated(req)) {
      return sendJson(res, 401, { error: 'Owner sign-in is required to edit the menu.' });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const item = await addMenuItem(body);
      return sendJson(res, 201, { item });
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const item = await updateMenuItem(body);
      return sendJson(res, 200, { item });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Could not update menu.' });
  }
};
