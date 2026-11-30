const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return process.env.JWT_SECRET;
};

const generateToken = (user, additionalClaims = {}) =>
  jwt.sign(
    {
      ...additionalClaims,
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    },
  );

const verifyToken = (token) => jwt.verify(token, getJwtSecret());

module.exports = { generateToken, verifyToken };