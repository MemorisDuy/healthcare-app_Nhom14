const bcrypt = require('bcrypt');
// eslint-disable-next-line no-unused-vars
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
// eslint-disable-next-line no-unused-vars
const { registerSchema, loginSchema, validate } = require('../utils/validation');

dotenv.config();

// Create logger for auth controller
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
 * Register new account
 */
const register = async (req, res) => {
  try {
    const { username, password, email, name, age, gender, address, role } = req.body;

    // Validate role
    const validRoles = ['patient', 'doctor', 'admin'];
    const userRole = role && validRoles.includes(role) ? role : 'patient';

    // Check if username already exists
    if (await isUsernameExists(username)) {
      return res.status(400).json({
        success: false,
        error: 'Username already exists'
      });
    }

    // Check if email already exists
    if (await isEmailExists(email)) {
      return res.status(400).json({
        success: false,
        error: 'Email already in use'
      });
    }

    // Create user with selected role
    const userId = await createUser(username, email, password, userRole);
    
    // Create profile corresponding to role
    if (userRole === 'patient') {
      await createPatient(userId, name || '', age || 0, gender || 'other', address || '');
    } else if (userRole === 'doctor') {
      await createDoctorProfile(name || username, email);
    }
    // Admin does not need additional profile

    // Send welcome email
    try {
      await sendWelcomeEmail(email, name);
    } catch (emailError) {
      logger.warn(`Cannot send welcome email to ${email}: ${emailError.message}`);
    }

    logger.info(`Registration successful: ${username} (ID: ${userId}, Role: ${userRole})`);
    
    res.status(201).json({
      success: true,
      message: 'Registration successful! Please login to use the system.',
      data: {
        userId,
        username,
        email,
        role: userRole
      }
    });
  } catch (err) {
    logger.error(`Registration error: ${err.message}`);
    
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        error: 'Username or email already exists'
      });
    }

    res.status(500).json({
      success: false,
      error: 'System error, please try again later'
    });
  }
};

/**
 * Login
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Authenticate user
    const user = await authenticateUser(username, password);
    if (!user) {
      logger.warn(`Login failed: ${username}`);
      return res.status(401).json({
        success: false,
        error: 'Username or password incorrect'
      });
    }

    // Create tokens
    const accessToken = generateToken({
      id: user.user_id,
      username: user.username,
      role: user.role
    }, '15m');

    const refreshToken = generateToken({
      id: user.user_id,
      username: user.username
    }, '7d');

    logger.info(`Login successful: ${username} (ID: ${user.user_id})`);

    res.json({
      success: true,
      message: 'Login successful',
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
    logger.error(`Login error: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error, please try again later'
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
        error: 'Refresh token not provided'
      });
    }

    // Verify refresh token
    const decoded = verifyToken(refreshToken);
    
    // Create new access token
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
    logger.error(`Refresh token error: ${err.message}`);
    res.status(401).json({
      success: false,
      error: 'Refresh token invalid or expired'
    });
  }
};

/**
 * Logout
 */
const logout = async (req, res) => {
  try {
    // In practice, can save token to blacklist
    logger.info(`User ${req.user.id} logged out`);
    
    res.json({
      success: true,
      message: 'Logout successful'
    });
  } catch (err) {
    logger.error(`Logout error: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get current user information
 */
const getCurrentUser = async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User information not found'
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
    logger.error(`Error getting user information: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Change password
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Please provide current password and new password'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters'
      });
    }

    // Get current user
    const user = await getUserByUsername(req.user.username);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Check current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        error: 'Current password incorrect'
      });
    }

    // Update new password
    const success = await updateUserPassword(user.user_id, newPassword);
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Cannot update password'
      });
    }

    logger.info(`User ${user.user_id} successfully changed password`);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (err) {
    logger.error(`Error changing password: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Forgot password - send reset email
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Please provide email'
      });
    }

    // Check if email exists
    const user = await getUserByEmail(email);
    if (!user) {
      // Return success to not reveal if email exists
      return res.json({
        success: true,
        message: 'If email exists, you will receive password reset instructions'
      });
    }

    // Create reset token
    const resetToken = generateToken({ id: user.user_id, email }, '1h');

    // Send reset password email
    try {
      await sendPasswordResetEmail(email, resetToken);
      logger.info(`Password reset email sent to ${email}`);
    } catch (emailError) {
      logger.error(`Error sending password reset email: ${emailError.message}`);
      return res.status(500).json({
        success: false,
        error: 'Cannot send email, please try again later'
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
      error: 'System error'
    });
  }
};

/**
 * Reset password
 */
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Please provide token and new password'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters'
      });
    }

    // Verify reset token
    const decoded = verifyToken(token);
    
    // Update password
    const success = await updateUserPassword(decoded.id, newPassword);
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Cannot update password'
      });
    }

    logger.info(`User ${decoded.id} successfully reset password`);

    res.json({
      success: true,
      message: 'Password reset successful'
    });
  } catch (err) {
    logger.error(`Error resetting password: ${err.message}`);
    
    if (err.message.includes('Token expired') || err.message.includes('Token invalid')) {
      return res.status(400).json({
        success: false,
        error: 'Token invalid or expired'
      });
    }

    res.status(500).json({
      success: false,
      error: 'System error'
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