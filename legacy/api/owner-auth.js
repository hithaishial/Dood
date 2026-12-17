const { sendJson, readJsonBody } = require('./_lib/http');
const {
  isOwnerAuthenticated,
  verifyPasscode,
  createSessionToken,
  buildSessionCookie,
  buildClearCookie
} = require('./_lib/auth');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      return sendJson(res, 200, { ownerAuthenticated: isOwnerAuthenticated(req) });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!verifyPasscode(body.passcode)) {
        return sendJson(res, 401, { error: 'Incorrect owner passcode. Please try again.' });
      }
      const token = createSessionToken();
      return sendJson(
        res,
        200,
        { ownerAuthenticated: true, message: 'Signed in to Owner Dashboard.' },
        { 'Set-Cookie': buildSessionCookie(token) }
      );
    }

    if (req.method === 'DELETE') {
      return sendJson(
        res,
        200,
        { ownerAuthenticated: false, message: 'Signed out of Owner Dashboard.' },
        { 'Set-Cookie': buildClearCookie() }
      );
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { error: err.message || 'Authentication error.' });
  }
};
