/**
 * AUTHENTICATION MIDDLEWARE
 * Middleware xử lý xác thực và phân quyền
 */

const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const winston = require('winston');

// Load environment variables
dotenv.config();

// Logger cho authentication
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

/**
 * Middleware xác thực cơ bản
 * Kiểm tra JWT token và thêm thông tin user vào request
 */
const authMiddleware = async (req, res, next) => {
  try {
    // Lấy token từ header Authorization
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7) // Bỏ "Bearer " ở đầu
      : null;

    // Kiểm tra có token không
    if (!token) {
      logger.warn(`Truy cập không có token từ IP: ${req.ip}`);
      return res.status(401).json({
        success: false,
        error: 'Không có token xác thực',
        message: 'Vui lòng đăng nhập để tiếp tục'
      });
    }

    // Xác minh token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Thêm thông tin user vào request object
    req.user = {
        ...decoded,
        user_id: decoded.id // Thêm user_id để tương thích với database
    };
    
    logger.info(`User ${decoded.id} (${decoded.role}) đã xác thực thành công từ IP: ${req.ip}`);
    
    // Tiếp tục xử lý request
    next();
    
  } catch (err) {
    logger.error(`Lỗi xác thực token từ IP ${req.ip}: ${err.message}`);

    // Xử lý các loại lỗi JWT khác nhau
    if (err.name === 'TokenExpiredError') {
      logger.warn(`Token hết hạn từ IP ${req.ip}: ${err.message}`);
      return res.status(401).json({
        success: false,
        error: 'Token đã hết hạn',
        message: 'Vui lòng đăng nhập lại',
        code: 'TOKEN_EXPIRED',
        redirect: '/login' // Thêm thông tin redirect
      });
    }

    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Token không hợp lệ',
        message: 'Token xác thực không đúng định dạng'
      });
    }

    if (err.name === 'NotBeforeError') {
      return res.status(401).json({
        success: false,
        error: 'Token chưa có hiệu lực',
        message: 'Token chưa đến thời gian sử dụng'
      });
    }

    // Lỗi khác
    return res.status(401).json({
      success: false,
      error: 'Lỗi xác thực',
      message: 'Không thể xác thực token'
    });
  }
};

/**
 * Middleware kiểm tra quyền admin
 * Chỉ cho phép user có role 'admin' truy cập
 */
const adminMiddleware = async (req, res, next) => {
  try {
    // Kiểm tra đã xác thực chưa
    if (!req.user) {
      logger.warn(`Truy cập admin không có thông tin user từ IP: ${req.ip}`);
      return res.status(401).json({
        success: false,
        error: 'Chưa xác thực',
        message: 'Vui lòng đăng nhập trước'
      });
    }

    // Kiểm tra role admin
    if (req.user.role !== 'admin') {
      logger.warn(`User ${req.user.user_id} (${req.user.role}) cố gắng truy cập admin từ IP: ${req.ip}`);
      return res.status(403).json({
        success: false,
        error: 'Không có quyền truy cập',
        message: 'Chỉ quản trị viên mới có quyền truy cập tính năng này'
      });
    }

    logger.info(`Admin ${req.user.user_id} truy cập thành công từ IP: ${req.ip}`);
    next();
    
  } catch (err) {
    logger.error(`Lỗi admin middleware: ${err.message}`);
    return res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống',
      message: 'Không thể kiểm tra quyền admin'
    });
  }
};

/**
 * Middleware kiểm tra quyền doctor
 * Cho phép user có role 'doctor' hoặc 'admin' truy cập
 */
const doctorMiddleware = async (req, res, next) => {
  try {
    // Kiểm tra đã xác thực chưa
    if (!req.user) {
      logger.warn(`Truy cập doctor không có thông tin user từ IP: ${req.ip}`);
      return res.status(401).json({
        success: false,
        error: 'Chưa xác thực',
        message: 'Vui lòng đăng nhập trước'
      });
    }

    // Kiểm tra role doctor hoặc admin
    if (!['admin', 'doctor'].includes(req.user.role)) {
      logger.warn(`User ${req.user.user_id} (${req.user.role}) cố gắng truy cập chức năng bác sĩ từ IP: ${req.ip}`);
      return res.status(403).json({
        success: false,
        error: 'Không có quyền truy cập',
        message: 'Chỉ bác sĩ và quản trị viên mới có quyền truy cập tính năng này'
      });
    }

    logger.info(`Doctor/Admin ${req.user.user_id} (${req.user.role}) truy cập thành công từ IP: ${req.ip}`);
    next();
    
  } catch (err) {
    logger.error(`Lỗi doctor middleware: ${err.message}`);
    return res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống',
      message: 'Không thể kiểm tra quyền bác sĩ'
    });
  }
};

/**
 * Middleware kiểm tra quyền patient
 * Cho phép user có role 'patient' hoặc 'admin' truy cập
 */
const patientMiddleware = async (req, res, next) => {
  try {
    // Kiểm tra đã xác thực chưa
    if (!req.user) {
      logger.warn(`Truy cập patient không có thông tin user từ IP: ${req.ip}`);
      return res.status(401).json({
        success: false,
        error: 'Chưa xác thực',
        message: 'Vui lòng đăng nhập trước'
      });
    }

    // Kiểm tra role patient hoặc admin
    if (!['admin', 'patient'].includes(req.user.role)) {
      logger.warn(`User ${req.user.user_id} (${req.user.role}) cố gắng truy cập chức năng bệnh nhân từ IP: ${req.ip}`);
      return res.status(403).json({
        success: false,
        error: 'Không có quyền truy cập',
        message: 'Chỉ bệnh nhân và quản trị viên mới có quyền truy cập tính năng này'
      });
    }

    logger.info(`Patient/Admin ${req.user.user_id} (${req.user.role}) truy cập thành công từ IP: ${req.ip}`);
    next();
    
  } catch (err) {
    logger.error(`Lỗi patient middleware: ${err.message}`);
    return res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống',
      message: 'Không thể kiểm tra quyền bệnh nhân'
    });
  }
};

/**
 * Middleware kiểm tra quyền truy cập resource
 * Kiểm tra user có quyền truy cập resource cụ thể không
 */
const resourceAccessMiddleware = (resourceType) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Chưa xác thực'
        });
      }

      const userId = req.user.user_id;
      const userRole = req.user.role;
      const resourceId = req.params.id || req.params.userId || req.params.patientId;

      // Admin có quyền truy cập tất cả
      if (userRole === 'admin') {
        return next();
      }

      // Kiểm tra quyền truy cập theo loại resource
      switch (resourceType) {
        case 'user':
          // User chỉ có thể truy cập thông tin của chính mình
          if (parseInt(resourceId) !== userId) {
            return res.status(403).json({
              success: false,
              error: 'Không có quyền truy cập',
              message: 'Bạn chỉ có thể truy cập thông tin của chính mình'
            });
          }
          break;

        case 'patient':
          // Patient chỉ có thể truy cập thông tin của chính mình
          if (parseInt(resourceId) !== userId) {
            return res.status(403).json({
              success: false,
              error: 'Không có quyền truy cập',
              message: 'Bạn chỉ có thể truy cập thông tin bệnh nhân của chính mình'
            });
          }
          break;

        case 'appointment':
          // Cần kiểm tra thêm logic phức tạp hơn
          // Tạm thời cho phép tất cả user đã xác thực
          break;

        default:
          logger.warn(`Unknown resource type: ${resourceType}`);
          break;
      }

      next();
      
    } catch (err) {
      logger.error(`Lỗi resource access middleware: ${err.message}`);
      return res.status(500).json({
        success: false,
        error: 'Lỗi hệ thống',
        message: 'Không thể kiểm tra quyền truy cập resource'
      });
    }
  };
};

/**
 * Middleware kiểm tra rate limiting cho authentication
 * Giới hạn số lần đăng nhập từ một IP
 */
const authRateLimitMiddleware = (req, res, next) => {
  // Đây là một implementation đơn giản
  // Trong production nên sử dụng redis hoặc memory store
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 phút
  const maxAttempts = 5; // Tối đa 5 lần thử

  // Lưu trữ tạm thời trong memory (không nên dùng trong production)
  if (!global.authAttempts) {
    global.authAttempts = new Map();
  }

  const attempts = global.authAttempts.get(ip) || [];
  
  // Lọc các attempt trong window
  const recentAttempts = attempts.filter(time => now - time < windowMs);
  
  if (recentAttempts.length >= maxAttempts) {
    logger.warn(`Rate limit exceeded for IP: ${ip}`);
    return res.status(429).json({
      success: false,
      error: 'Quá nhiều lần thử đăng nhập',
      message: 'Vui lòng thử lại sau 15 phút'
    });
  }

  // Thêm attempt hiện tại
  recentAttempts.push(now);
  global.authAttempts.set(ip, recentAttempts);

  next();
};

/**
 * Middleware ghi log request
 * Ghi log tất cả request đến API
 */
const requestLogMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  // Ghi log request
  logger.info({
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  // Override res.end để ghi log response
  const originalEnd = res.end;
  res.end = function(chunk, encoding) {
    const duration = Date.now() - startTime;
    
    logger.info({
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });

    originalEnd.call(this, chunk, encoding);
  };

  next();
};

/**
 * Utility function: Tạo JWT token
 */
const generateToken = (payload) => {
  try {
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '7d',
      issuer: 'healthcare-app',
      audience: 'healthcare-users'
    });
    
    logger.info(`Token được tạo cho user ID: ${payload.id}, role: ${payload.role}`);
    return token;
  } catch (error) {
    logger.error(`Lỗi tạo token: ${error.message}`);
    throw new Error('Không thể tạo token');
  }
};

/**
 * Utility function: Xác minh JWT token
 */
const verifyToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    logger.info(`Token được xác minh cho user ID: ${decoded.id}`);
    return decoded;
  } catch (error) {
    logger.error(`Lỗi xác minh token: ${error.message}`);
    
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token đã hết hạn');
    }
    
    if (error.name === 'JsonWebTokenError') {
      throw new Error('Token không hợp lệ');
    }
    
    throw new Error('Lỗi xác minh token');
  }
};

/**
 * Utility function: Decode token without verification
 * Dùng để lấy thông tin từ token mà không cần verify
 */
const decodeToken = (token) => {
  try {
    const decoded = jwt.decode(token);
    return decoded;
  } catch (error) {
    logger.error(`Lỗi decode token: ${error.message}`);
    return null;
  }
};

/**
 * Utility function: Kiểm tra token có sắp hết hạn không
 */
const isTokenExpiringSoon = (token, hoursThreshold = 24) => {
  try {
    const decoded = jwt.decode(token);
    if (!decoded || !decoded.exp) {
      return false;
    }
    
    const now = Math.floor(Date.now() / 1000);
    const expirationTime = decoded.exp;
    const hoursUntilExpiry = (expirationTime - now) / 3600;
    
    return hoursUntilExpiry <= hoursThreshold;
  } catch (error) {
    logger.error(`Lỗi kiểm tra token expiry: ${error.message}`);
    return false;
  }
};

// Export các middleware và utility functions
module.exports = {
  // Middleware functions
  authMiddleware,
  adminMiddleware,
  doctorMiddleware,
  patientMiddleware,
  resourceAccessMiddleware,
  authRateLimitMiddleware,
  requestLogMiddleware,
  
  // Utility functions
  generateToken,
  verifyToken,
  decodeToken,
  isTokenExpiringSoon,
  
  // Logger
  logger
};