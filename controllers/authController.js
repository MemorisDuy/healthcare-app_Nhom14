const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const winston = require('winston');

const { 
  createUser, 
  getUserById,
  getUserByUsername, 
  getUserByEmail,
  authenticateUser,
  isUsernameExists,
  isEmailExists,
  updateUserPassword
} = require('../models/user');
const { createPatient } = require('../models/patient');
const { createDoctorProfile } = require('../models/doctor');
const { generateToken, verifyToken } = require('../utils/jwt');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../utils/email');
const { registerSchema, loginSchema, validate } = require('../utils/validation');

dotenv.config();

// Tạo logger cho auth controller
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
 * Đăng ký tài khoản mới
 */
const register = async (req, res) => {
  try {
    const { username, password, email, name, age, gender, address, role } = req.body;

    // Validate role
    const validRoles = ['patient', 'doctor', 'admin'];
    const userRole = role && validRoles.includes(role) ? role : 'patient';

    // Kiểm tra username đã tồn tại
    if (await isUsernameExists(username)) {
      return res.status(400).json({
        success: false,
        error: 'Tên đăng nhập đã tồn tại'
      });
    }

    // Kiểm tra email đã tồn tại
    if (await isEmailExists(email)) {
      return res.status(400).json({
        success: false,
        error: 'Email đã được sử dụng'
      });
    }

    // Tạo user với role được chọn
    const userId = await createUser(username, email, password, userRole);
    
    // Tạo profile tương ứng với role
    if (userRole === 'patient') {
      await createPatient(userId, name || '', age || 0, gender || 'other', address || '');
    } else if (userRole === 'doctor') {
      await createDoctorProfile(name || username, email);
    }
    // Admin không cần tạo thêm profile

    // Gửi email chào mừng
    try {
      await sendWelcomeEmail(email, name);
    } catch (emailError) {
      logger.warn(`Không thể gửi email chào mừng cho ${email}: ${emailError.message}`);
    }

    logger.info(`Đăng ký thành công: ${username} (ID: ${userId}, Role: ${userRole})`);
    
    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công! Vui lòng đăng nhập để sử dụng hệ thống.',
      data: {
        userId,
        username,
        email,
        role: userRole
      }
    });
  } catch (err) {
    logger.error(`Lỗi đăng ký: ${err.message}`);
    
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        error: 'Tên đăng nhập hoặc email đã tồn tại'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Đăng nhập
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Xác thực user
    const user = await authenticateUser(username, password);
    if (!user) {
      logger.warn(`Đăng nhập thất bại: ${username}`);
      return res.status(401).json({
        success: false,
        error: 'Tên đăng nhập hoặc mật khẩu không đúng'
      });
    }

    // Tạo tokens
    const accessToken = generateToken({
      id: user.user_id,
      username: user.username,
      role: user.role
    }, '15m');

    const refreshToken = generateToken({
      id: user.user_id,
      username: user.username
    }, '7d');

    logger.info(`Đăng nhập thành công: ${username} (ID: ${user.user_id})`);

    res.json({
      success: true,
      message: 'Đăng nhập thành công',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user.user_id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (err) {
    logger.error(`Lỗi đăng nhập: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Refresh access token
 */
const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        error: 'Refresh token không được cung cấp'
      });
    }

    // Verify refresh token
    const decoded = verifyToken(refreshToken);
    
    // Tạo access token mới
    const newAccessToken = generateToken({
      id: decoded.id,
      username: decoded.username,
      role: decoded.role
    }, '15m');

    logger.info(`Refresh token thành công cho user ${decoded.id}`);

    res.json({
      success: true,
      data: {
        accessToken: newAccessToken
      }
    });
  } catch (err) {
    logger.error(`Lỗi refresh token: ${err.message}`);
    res.status(401).json({
      success: false,
      error: 'Refresh token không hợp lệ hoặc đã hết hạn'
    });
  }
};

/**
 * Đăng xuất
 */
const logout = async (req, res) => {
  try {
    // Trong thực tế, có thể lưu token vào blacklist
    logger.info(`User ${req.user.id} đã đăng xuất`);
    
    res.json({
      success: true,
      message: 'Đăng xuất thành công'
    });
  } catch (err) {
    logger.error(`Lỗi đăng xuất: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy thông tin user hiện tại
 */
const getCurrentUser = async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy thông tin user'
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.user_id,
          username: user.username,
          email: user.email,
          role: user.role,
          createdAt: user.created_at
        }
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy thông tin user: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Đổi mật khẩu
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Mật khẩu mới phải có ít nhất 6 ký tự'
      });
    }

    // Lấy user hiện tại
    const user = await getUserByUsername(req.user.username);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy user'
      });
    }

    // Kiểm tra mật khẩu hiện tại
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        error: 'Mật khẩu hiện tại không đúng'
      });
    }

    // Cập nhật mật khẩu mới
    const success = await updateUserPassword(user.user_id, newPassword);
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Không thể cập nhật mật khẩu'
      });
    }

    logger.info(`User ${user.user_id} đã đổi mật khẩu thành công`);

    res.json({
      success: true,
      message: 'Đổi mật khẩu thành công'
    });
  } catch (err) {
    logger.error(`Lỗi đổi mật khẩu: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Quên mật khẩu - gửi email reset
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp email'
      });
    }

    // Kiểm tra email có tồn tại không
    const user = await getUserByEmail(email);
    if (!user) {
      // Trả về success để không tiết lộ email có tồn tại hay không
      return res.json({
        success: true,
        message: 'Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu'
      });
    }

    // Tạo reset token
    const resetToken = generateToken({ id: user.user_id, email }, '1h');

    // Gửi email reset password
    try {
      await sendPasswordResetEmail(email, resetToken);
      logger.info(`Email reset password đã gửi cho ${email}`);
    } catch (emailError) {
      logger.error(`Lỗi gửi email reset password: ${emailError.message}`);
      return res.status(500).json({
        success: false,
        error: 'Không thể gửi email, vui lòng thử lại sau'
      });
    }

    res.json({
      success: true,
      message: 'Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu'
    });
  } catch (err) {
    logger.error(`Lỗi forgot password: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Reset mật khẩu
 */
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp token và mật khẩu mới'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Mật khẩu mới phải có ít nhất 6 ký tự'
      });
    }

    // Verify reset token
    const decoded = verifyToken(token);
    
    // Cập nhật mật khẩu
    const success = await updateUserPassword(decoded.id, newPassword);
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Không thể cập nhật mật khẩu'
      });
    }

    logger.info(`User ${decoded.id} đã reset mật khẩu thành công`);

    res.json({
      success: true,
      message: 'Đặt lại mật khẩu thành công'
    });
  } catch (err) {
    logger.error(`Lỗi reset password: ${err.message}`);
    
    if (err.message.includes('Token đã hết hạn') || err.message.includes('Token không hợp lệ')) {
      return res.status(400).json({
        success: false,
        error: 'Token không hợp lệ hoặc đã hết hạn'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  getCurrentUser,
  changePassword,
  forgotPassword,
  resetPassword
};