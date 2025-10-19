const db = require('../config/database');
const bcrypt = require('bcrypt');
const winston = require('winston');

// Tạo logger cho user model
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
 * Tạo user mới
 * @param {string} username - Tên đăng nhập
 * @param {string} email - Email
 * @param {string} password - Mật khẩu (sẽ được hash)
 * @param {string} role - Vai trò (patient, doctor, admin)
 * @returns {Promise<number>} ID của user mới tạo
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

    logger.info(`Tạo user thành công: ${username} (ID: ${result.insertId})`);
    return result.insertId;
  } catch (err) {
    logger.error(`Lỗi tạo user ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy user theo ID
 * @param {number} userId - ID của user
 * @returns {Promise<Object|null>} Thông tin user hoặc null
 */
const getUserById = async (userId) => {
  try {
    const [rows] = await db.execute(
      'SELECT user_id, username, email, role, created_at FROM users WHERE user_id = ?',
      [userId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy user với ID: ${userId}`);
      return null;
    }

    logger.info(`Lấy thông tin user thành công: ${rows[0].username}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy user theo ID ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy user theo username
 * @param {string} username - Tên đăng nhập
 * @returns {Promise<Object|null>} Thông tin user hoặc null
 */
const getUserByUsername = async (username) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy user với username: ${username}`);
      return null;
    }

    logger.info(`Lấy thông tin user thành công: ${username}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy user theo username ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy user theo email
 * @param {string} email - Email
 * @returns {Promise<Object|null>} Thông tin user hoặc null
 */
const getUserByEmail = async (email) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy user với email: ${email}`);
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
 * Xác thực user (kiểm tra username và password)
 * @param {string} username - Tên đăng nhập
 * @param {string} password - Mật khẩu
 * @returns {Promise<Object|null>} Thông tin user hoặc null
 */
const authenticateUser = async (username, password) => {
  try {
    const user = await getUserByUsername(username);
    if (!user) {
      logger.warn(`Đăng nhập thất bại - không tìm thấy user: ${username}`);
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      logger.warn(`Đăng nhập thất bại - mật khẩu sai cho user: ${username}`);
      return null;
    }

    // Trả về user không bao gồm password
    const { password: _, ...userWithoutPassword } = user;
    logger.info(`Đăng nhập thành công: ${username}`);
    return userWithoutPassword;
  } catch (err) {
    logger.error(`Lỗi xác thực user ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật thông tin user
 * @param {number} userId - ID của user
 * @param {Object} updateData - Dữ liệu cần cập nhật
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updateUser = async (userId, updateData) => {
  try {
    const allowedFields = ['username', 'email', 'role'];
    const fields = [];
    const values = [];

    // Chỉ cho phép cập nhật các field được phép
    for (const [key, value] of Object.entries(updateData)) {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      logger.warn(`Không có field nào được cập nhật cho user ${userId}`);
      return false;
    }

    values.push(userId);
    const [result] = await db.execute(
      `UPDATE users SET ${fields.join(', ')} WHERE user_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy user để cập nhật: ${userId}`);
      return false;
    }

    logger.info(`Cập nhật user thành công: ${userId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật user ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật mật khẩu user
 * @param {number} userId - ID của user
 * @param {string} newPassword - Mật khẩu mới
 * @returns {Promise<boolean>} Kết quả cập nhật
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
      logger.warn(`Không tìm thấy user để cập nhật mật khẩu: ${userId}`);
      return false;
    }

    logger.info(`Cập nhật mật khẩu user thành công: ${userId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật mật khẩu user ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa user
 * @param {number} userId - ID của user
 * @returns {Promise<boolean>} Kết quả xóa
 */
const deleteUser = async (userId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM users WHERE user_id = ?',
      [userId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy user để xóa: ${userId}`);
      return false;
    }

    logger.info(`Xóa user thành công: ${userId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi xóa user ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy tất cả users với phân trang
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @param {string} role - Lọc theo role (optional)
 * @param {string} search - Tìm kiếm theo username/email (optional)
 * @returns {Promise<Object>} Danh sách users và thông tin phân trang
 */
const getAllUsers = async (page = 1, limit = 10, role = null, search = null) => {
  try {
    const offset = (page - 1) * limit;
    let queryParams = [];
    const conditions = [];

    if (role) {
      conditions.push('role = ?');
      queryParams.push(role);
    }

    if (search) {
      conditions.push('(username LIKE ? OR email LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    // Lấy tổng số records
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM users ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Lấy danh sách users
    const [rows] = await db.execute(
      `SELECT user_id, username, email, role, created_at FROM users ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy danh sách users thành công: ${rows.length} users (trang ${page}/${totalPages})`);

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
    logger.error(`Lỗi lấy danh sách users: ${err.message}`);
    throw err;
  }
};

/**
 * Kiểm tra username đã tồn tại chưa
 * @param {string} username - Tên đăng nhập
 * @returns {Promise<boolean>} True nếu đã tồn tại
 */
const isUsernameExists = async (username) => {
  try {
    const [rows] = await db.execute(
      'SELECT user_id FROM users WHERE username = ?',
      [username]
    );
    return rows.length > 0;
  } catch (err) {
    logger.error(`Lỗi kiểm tra username ${username}: ${err.message}`);
    throw err;
  }
};

/**
 * Kiểm tra email đã tồn tại chưa
 * @param {string} email - Email
 * @returns {Promise<boolean>} True nếu đã tồn tại
 */
const isEmailExists = async (email) => {
  try {
    const [rows] = await db.execute(
      'SELECT user_id FROM users WHERE email = ?',
      [email]
    );
    return rows.length > 0;
  } catch (err) {
    logger.error(`Lỗi kiểm tra email ${email}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê users
 * @returns {Promise<Object>} Thống kê users
 */
const getUserStats = async () => {
  try {
    // Lấy tổng số users
    const [totalResult] = await db.execute('SELECT COUNT(*) as total FROM users');
    const total = totalResult[0].total;

    // Thống kê theo vai trò
    const [roleResult] = await db.execute(
      'SELECT role, COUNT(*) as count FROM users GROUP BY role'
    );

    logger.info('Lấy thống kê users thành công');

    return {
      total,
      byRole: roleResult
    };
  } catch (err) {
    logger.error(`Lỗi lấy thống kê users: ${err.message}`);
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
  isEmailExists,
  getUserStats
};
