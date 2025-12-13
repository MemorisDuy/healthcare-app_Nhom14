const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

/**
 * Tạo JWT token cho user
 * @param {Object} payload - Thông tin user (id, username, role)
 * @param {string} expiresIn - Thời gian hết hạn (mặc định: 30d)
 * @returns {string} JWT token
 */
const generateToken = (payload, expiresIn = '30d') => {
  try {
    return jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: expiresIn,
      issuer: 'healthcare-app',
      audience: 'healthcare-users'
    });
  } catch (error) {
    throw new Error('Lỗi tạo token: ' + error.message);
  }
};

/**
 * Verify JWT token
 * @param {string} token - JWT token cần verify
 * @returns {Object} Decoded payload
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'healthcare-app',
      audience: 'healthcare-users'
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token đã hết hạn');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Token không hợp lệ');
    } else {
      throw new Error('Lỗi verify token: ' + error.message);
    }
  }
};

/**
 * Decode token mà không verify (để xem thông tin)
 * @param {string} token - JWT token
 * @returns {Object} Decoded payload
 */
const decodeToken = (token) => {
  try {
    return jwt.decode(token);
  } catch (error) {
    throw new Error('Lỗi decode token: ' + error.message);
  }
};

/**
 * Tạo refresh token
 * @param {Object} payload - Thông tin user
 * @returns {string} Refresh token
 */
const generateRefreshToken = (payload) => {
  try {
    return jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '30d',
      issuer: 'healthcare-app',
      audience: 'healthcare-refresh'
    });
  } catch (error) {
    throw new Error('Lỗi tạo refresh token: ' + error.message);
  }
};

/**
 * Verify refresh token
 * @param {string} token - Refresh token
 * @returns {Object} Decoded payload
 */
const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'healthcare-app',
      audience: 'healthcare-refresh'
    });
  } catch (error) {
    throw new Error('Refresh token không hợp lệ: ' + error.message);
  }
};

module.exports = {
  generateToken,
  verifyToken,
  decodeToken,
  generateRefreshToken,
  verifyRefreshToken
};