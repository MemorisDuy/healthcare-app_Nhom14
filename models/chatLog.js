const db = require('../config/database');
const winston = require('winston');

// Tạo logger cho chatLog model
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/chat.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tạo chat log mới
 * @param {number} userId - ID của user
 * @param {string} query - Câu hỏi từ user
 * @param {string} response - Phản hồi từ AI
 * @returns {Promise<number>} ID của chat log mới tạo
 */
const createChatLog = async (userId, query, response) => {
  try {
    const [result] = await db.execute(
      'INSERT INTO chat_logs (user_id, query, response) VALUES (?, ?, ?)',
      [userId, query, response]
    );

    logger.info(`Tạo chat log thành công: User ${userId} - Query: ${query.substring(0, 50)}... (ID: ${result.insertId})`);
    return result.insertId;
  } catch (err) {
    logger.error(`Lỗi tạo chat log: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy chat log theo ID
 * @param {number} logId - ID của chat log
 * @returns {Promise<Object|null>} Thông tin chat log hoặc null
 */
const getChatLogById = async (logId) => {
  try {
    const [rows] = await db.execute(
      `SELECT c.*, u.username, u.email
       FROM chat_logs c
       LEFT JOIN users u ON c.user_id = u.user_id
       WHERE c.log_id = ?`,
      [logId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy chat log với ID: ${logId}`);
      return null;
    }

    logger.info(`Lấy thông tin chat log thành công: ${logId}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy chat log theo ID ${logId}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật chat log
 * @param {number} logId - ID của chat log
 * @param {Object} updateData - Dữ liệu cần cập nhật
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updateChatLog = async (logId, updateData) => {
  try {
    const allowedFields = ['query', 'response'];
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
      logger.warn(`Không có field nào được cập nhật cho chat log ${logId}`);
      return false;
    }

    values.push(logId);
    const [result] = await db.execute(
      `UPDATE chat_logs SET ${fields.join(', ')} WHERE log_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy chat log để cập nhật: ${logId}`);
      return false;
    }

    logger.info(`Cập nhật chat log thành công: ${logId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật chat log ${logId}: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa chat log
 * @param {number} logId - ID của chat log
 * @returns {Promise<boolean>} Kết quả xóa
 */
const deleteChatLog = async (logId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM chat_logs WHERE log_id = ?',
      [logId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy chat log để xóa: ${logId}`);
      return false;
    }

    logger.info(`Xóa chat log thành công: ${logId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi xóa chat log ${logId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy chat logs của user
 * @param {number} userId - ID của user
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @returns {Promise<Object>} Danh sách chat logs và thông tin phân trang
 */
const getChatLogsByUser = async (userId, page = 1, limit = 10) => {
  try {
    // Đảm bảo page và limit là số nguyên
    page = parseInt(page) || 1;
    limit = parseInt(limit) || 10;
    const offset = (page - 1) * limit;

    // Lấy tổng số records
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM chat_logs WHERE user_id = ?',
      [userId]
    );
    const total = countResult[0].total;

    // Lấy danh sách chat logs - dùng query thay vì execute để tránh lỗi LIMIT
    const [rows] = await db.query(
      `SELECT c.*, u.username, u.email
       FROM chat_logs c
       LEFT JOIN users u ON c.user_id = u.user_id
       WHERE c.user_id = ?
       ORDER BY c.date DESC
       LIMIT ${limit} OFFSET ${offset}`,
      [userId]
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy chat logs của user thành công: ${rows.length} chat logs (trang ${page}/${totalPages})`);

    return {
      chatLogs: rows,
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
    logger.error(`Lỗi lấy chat logs của user ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy tất cả chat logs với phân trang
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @param {string} search - Tìm kiếm theo query hoặc response 
 * @returns {Promise<Object>} Danh sách chat logs và thông tin phân trang
 */
const getAllChatLogs = async (page = 1, limit = 10, search = null) => {
  try {
    const offset = (page - 1) * limit;
    let whereClause = '';
    let queryParams = [];

    if (search) {
      whereClause = 'WHERE c.query LIKE ? OR c.response LIKE ? OR u.username LIKE ?';
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Lấy tổng số records
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total 
       FROM chat_logs c
       LEFT JOIN users u ON c.user_id = u.user_id
       ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Lấy danh sách chat logs
    const [rows] = await db.execute(
      `SELECT c.*, u.username, u.email
       FROM chat_logs c
       LEFT JOIN users u ON c.user_id = u.user_id
       ${whereClause}
       ORDER BY c.date DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy danh sách chat logs thành công: ${rows.length} chat logs (trang ${page}/${totalPages})`);

    return {
      chatLogs: rows,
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
    logger.error(`Lỗi lấy danh sách chat logs: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy chat logs theo khoảng thời gian
 * @param {Date} startDate - Ngày bắt đầu
 * @param {Date} endDate - Ngày kết thúc
 * @param {number} userId - ID của user 
 * @returns {Promise<Array>} Danh sách chat logs
 */
const getChatLogsByDateRange = async (startDate, endDate, userId = null) => {
  try {
    let whereClause = 'WHERE c.date BETWEEN ? AND ?';
    let queryParams = [startDate, endDate];

    if (userId) {
      whereClause += ' AND c.user_id = ?';
      queryParams.push(userId);
    }

    const [rows] = await db.execute(
      `SELECT c.*, u.username, u.email
       FROM chat_logs c
       LEFT JOIN users u ON c.user_id = u.user_id
       ${whereClause}
       ORDER BY c.date DESC`,
      queryParams
    );

    logger.info(`Lấy chat logs theo khoảng thời gian thành công: ${rows.length} chat logs từ ${startDate.toDateString()} đến ${endDate.toDateString()}`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy chat logs theo khoảng thời gian: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê chat logs
 * @returns {Promise<Object>} Thống kê chat logs
 */
const getChatLogStats = async () => {
  try {
    // Tổng số chat logs
    const [totalResult] = await db.execute('SELECT COUNT(*) as total FROM chat_logs');
    const total = totalResult[0].total;

    // Thống kê theo tháng (6 tháng gần nhất)
    const [monthlyResult] = await db.execute(`
      SELECT 
        DATE_FORMAT(date, '%Y-%m') as month,
        COUNT(*) as count
      FROM chat_logs 
      WHERE date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY month
      ORDER BY month DESC
    `);

    // Thống kê theo user (top 10 users có nhiều chat nhất)
    const [userResult] = await db.execute(`
      SELECT u.username, COUNT(c.log_id) as chat_count
      FROM chat_logs c
      LEFT JOIN users u ON c.user_id = u.user_id
      GROUP BY c.user_id, u.username
      ORDER BY chat_count DESC
      LIMIT 10
    `);

    // Thống kê theo giờ trong ngày
    const [hourlyResult] = await db.execute(`
      SELECT 
        HOUR(date) as hour,
        COUNT(*) as count
      FROM chat_logs 
      GROUP BY hour
      ORDER BY hour
    `);

    logger.info('Lấy thống kê chat logs thành công');

    return {
      total,
      monthly: monthlyResult,
      topUsers: userResult,
      hourly: hourlyResult
    };
  } catch (err) {
    logger.error(`Lỗi lấy thống kê chat logs: ${err.message}`);
    throw err;
  }
};

/**
 * Tìm kiếm chat logs
 * @param {string} searchTerm - Từ khóa tìm kiếm
 * @param {number} limit - Giới hạn kết quả
 * @returns {Promise<Array>} Danh sách chat logs tìm được
 */
const searchChatLogs = async (searchTerm, limit = 20) => {
  try {
    const [rows] = await db.execute(
      `SELECT c.*, u.username, u.email
       FROM chat_logs c
       LEFT JOIN users u ON c.user_id = u.user_id
       WHERE c.query LIKE ? OR c.response LIKE ? OR u.username LIKE ?
       ORDER BY c.date DESC
       LIMIT ?`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, limit]
    );

    logger.info(`Tìm kiếm chat logs thành công: ${rows.length} kết quả cho "${searchTerm}"`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi tìm kiếm chat logs: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy chat logs gần đây
 * @param {number} limit - Số lượng chat logs
 * @returns {Promise<Array>} Danh sách chat logs gần đây
 */
const getRecentChatLogs = async (limit = 10) => {
  try {
    const [rows] = await db.execute(
      `SELECT c.*, u.username, u.email
       FROM chat_logs c
       LEFT JOIN users u ON c.user_id = u.user_id
       ORDER BY c.date DESC
       LIMIT ?`,
      [limit]
    );

    logger.info(`Lấy chat logs gần đây thành công: ${rows.length} chat logs`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy chat logs gần đây: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa chat logs cũ 
 * @param {number} days - Số ngày
 * @returns {Promise<number>} Số lượng chat logs đã xóa
 */
const deleteOldChatLogs = async (days = 90) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM chat_logs WHERE date < DATE_SUB(NOW(), INTERVAL ? DAY)',
      [days]
    );

    logger.info(`Xóa chat logs cũ thành công: ${result.affectedRows} chat logs (cũ hơn ${days} ngày)`);
    return result.affectedRows;
  } catch (err) {
    logger.error(`Lỗi xóa chat logs cũ: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa tất cả chat logs của một user
 * @param {number} userId - ID của user
 * @returns {Promise<number>} Số lượng chat logs đã xóa
 */
const deleteChatLogsByUserId = async (userId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM chat_logs WHERE user_id = ?',
      [userId]
    );

    logger.info(`Xóa lịch sử chat thành công cho user ${userId}: ${result.affectedRows} logs đã xóa`);
    return result.affectedRows;
  } catch (err) {
    logger.error(`Lỗi xóa lịch sử chat cho user ${userId}: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createChatLog,
  getChatLogById,
  updateChatLog,
  deleteChatLog,
  getChatLogsByUser,
  getAllChatLogs,
  getChatLogsByDateRange,
  getChatLogStats,
  searchChatLogs,
  getRecentChatLogs,
  deleteOldChatLogs,
  deleteChatLogsByUserId
};