const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'productivity_suite_default_jwt_secret_key';

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, department: user.department },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { signToken, verifyToken };
