const crypto = require('crypto');
const jwt = require('jsonwebtoken');

function randomToken() {
  return crypto.randomBytes(32).toString('hex');
}

function signJwt(user, roleName) {
  const token = jwt.sign(
    { id: user._id.toString(), role: roleName },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
  const { exp } = jwt.decode(token);
  return { token, expiresAt: new Date(exp * 1000).toISOString() };
}

module.exports = { randomToken, signJwt };