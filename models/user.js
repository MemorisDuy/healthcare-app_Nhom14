const db = require('../config/database');
const bcrypt = require('bcrypt');
const winston = require('winston');

// Create logger for user model
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/user.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Create new user
 * @param {string} username - Username
 * @param {string} email - Email
 * @param {string} password - Password (will be hashed)
 * @param {string} role - Role (patient, doctor, admin)
 * @returns {Promise<number>} ID of newly created user
 */
const createUser = async (username, email, password, role = 'patient') => {
  try {
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const [result] = await db.execute(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, role]
    );

    logger.info(`User created successfully: ${username} (ID: ${result.insertId})`);
    return result.insertId;
  } catch (err) {
    logger.error(`Error creating user ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Get user by ID
 * @param {number} userId - User ID
 * @returns {Promise<Object|null>} User information or null
 */
const getUserById = async (userId) => {
  try {
    const [rows] = await db.execute(
      'SELECT user_id, username, email, role, created_at FROM users WHERE user_id = ?',
      [userId]
    );

    if (rows.length === 0) {
      logger.warn(`User not found with ID: ${userId}`);
      return null;
    }

    logger.info(`User information retrieved successfully: ${rows[0].username}`);
    return rows[0];
  } catch (err) {
    logger.error(`Error getting user by ID ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Get user by username
 * @param {string} username - Username
 * @returns {Promise<Object|null>} User information or null
 */
const getUserByUsername = async (username) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      logger.warn(`User not found with username: ${username}`);
      return null;
    }

    logger.info(`User information retrieved successfully: ${username}`);
    return rows[0];
  } catch (err) {
    logger.error(`Error getting user by username ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Get user by email
 * @param {string} email - Email
 * @returns {Promise<Object|null>} User information or null
 */
const getUserByEmail = async (email) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      logger.warn(`User not found with email: ${email}`);
      return null;
    }

    logger.info(`Lấy thông tin user thành công: ${email}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy user theo email ${email}: ${err.message}`);
    throw err;
  }
};

/**
 * Authenticate user (check username and password)
 * @param {string} username - Username
 * @param {string} password - Password
 * @returns {Promise<Object|null>} User information or null
 */
const authenticateUser = async (username, password) => {
  try {
    const user = await getUserByUsername(username);
    if (!user) {
      logger.warn(`Login failed - user not found: ${username}`);
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      logger.warn(`Login failed - incorrect password for user: ${username}`);
      return null;
    }

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    logger.info(`Login successful: ${username}`);
    return userWithoutPassword;
  } catch (err) {
    logger.error(`Error authenticating user ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Update user information
 * @param {number} userId - User ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<boolean>} Update result
 */
const updateUser = async (userId, updateData) => {
  try {
    const allowedFields = ['username', 'email', 'role'];
    const fields = [];
    const values = [];

    // Only allow updating permitted fields
    for (const [key, value] of Object.entries(updateData)) {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      logger.warn(`No fields to update for user ${userId}`);
      return false;
    }

    values.push(userId);
    const [result] = await db.execute(
      `UPDATE users SET ${fields.join(', ')} WHERE user_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`User not found for update: ${userId}`);
      return false;
    }

    logger.info(`User updated successfully: ${userId}`);
    return true;
  } catch (err) {
    logger.error(`Error updating user ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Update user password
 * @param {number} userId - User ID
 * @param {string} newPassword - New password
 * @returns {Promise<boolean>} Update result
 */
const updateUserPassword = async (userId, newPassword) => {
  try {
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    const [result] = await db.execute(
      'UPDATE users SET password = ? WHERE user_id = ?',
      [hashedPassword, userId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`User not found to update password: ${userId}`);
      return false;
    }

    logger.info(`User password updated successfully: ${userId}`);
    return true;
  } catch (err) {
    logger.error(`Error updating user password ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Delete user
 * @param {number} userId - User ID
 * @returns {Promise<boolean>} Delete result
 */
const deleteUser = async (userId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM users WHERE user_id = ?',
      [userId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`User not found to delete: ${userId}`);
      return false;
    }

    logger.info(`User deleted successfully: ${userId}`);
    return true;
  } catch (err) {
    logger.error(`Error deleting user ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Get all users with pagination
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {string} role - Filter by role (optional)
 * @returns {Promise<Object>} Users list and pagination info
 */
const getAllUsers = async (page = 1, limit = 10, role = null) => {
  try {
    const offset = Math.floor(Math.floor((page - 1) * limit));
    let whereClause = '';
    let queryParams = [];

    if (role) {
      whereClause = 'WHERE role = ?';
      queryParams.push(role);
    }

    // Get total records count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM users ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Get users list
    const [rows] = await db.execute(
      `SELECT user_id, username, email, role, created_at FROM users ${whereClause} ORDER BY created_at DESC LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`,
      queryParams
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Users list retrieved successfully: ${rows.length} users (page ${page}/${totalPages})`);

    return {
      users: rows,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    };
  } catch (err) {
    logger.error(`Error getting users list: ${err.message}`);
    throw err;
  }
};

/**
 * Check if username already exists
 * @param {string} username - Username
 * @returns {Promise<boolean>} True if exists
 */
const isUsernameExists = async (username) => {
  try {
    const [rows] = await db.execute(
      'SELECT user_id FROM users WHERE username = ?',
      [username]
    );
    return rows.length > 0;
  } catch (err) {
    logger.error(`Error checking username ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Check if email already exists
 * @param {string} email - Email
 * @returns {Promise<boolean>} True if exists
 */
const isEmailExists = async (email) => {
  try {
    const [rows] = await db.execute(
      'SELECT user_id FROM users WHERE email = ?',
      [email]
    );
    return rows.length > 0;
  } catch (err) {
    logger.error(`Error checking email ${email}: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createUser,
  getUserById,
  getUserByUsername,
  getUserByEmail,
  authenticateUser,
  updateUser,
  updateUserPassword,
  deleteUser,
  getAllUsers,
  isUsernameExists,
  isEmailExists
};
