const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const winston = require('winston');

dotenv.config();

// Tạo logger cho authentication
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/auth.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Middleware xác thực JWT token
const authMiddleware = async(req, res, next) => {
  try {
    // Lấy token từ header Authorization
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      logger.warn('Truy cập không có token');
      return res.status(401).json({
        success: false,
        error: 'Không có token xác thực'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    logger.info(`User ${decoded.id} (${decoded.role}) đã xác thực thành công`);
    next();
  } catch (err) {
    logger.error(`Lỗi xác thực token: ${err.message}`);

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token đã hết hạn'
      });
    }

    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Token không hợp lệ'
      });
    }

    return res.status(401).json({
      success: false,
      error: 'Lỗi xác thực'
    });
  }
};

// Middleware kiểm tra quyền admin
const adminMiddleware = async(req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Chưa xác thực'
    });
  }

  if (req.user.role !== 'admin') {
    logger.warn(`User ${req.user.id} cố gắng truy cập admin nhưng không có quyền`);
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền truy cập'
    });
  }

  logger.info(`Admin ${req.user.id} truy cập thành công`);
  next();
};

// Middleware kiểm tra quyền doctor
const doctorMiddleware = async(req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Chưa xác thực'
    });
  }

  if (!['admin', 'doctor'].includes(req.user.role)) {
    logger.warn(`User ${req.user.id} cố gắng truy cập chức năng bác sĩ nhưng không có quyền`);
    return res.status(403).json({
      success: false,
      error: 'Chỉ bác sĩ và quản trị viên mới có quyền truy cập'
    });
  }

  next();
};

// Utility function để tạo JWT token
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Utility function để verify token
const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

module.exports = {
  authMiddleware,
  adminMiddleware,
  doctorMiddleware,
  generateToken,
  verifyToken,
  logger
};