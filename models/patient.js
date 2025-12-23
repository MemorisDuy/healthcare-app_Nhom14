const db = require('../config/database');
const winston = require('winston');

// Tạo logger cho patient model
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/patient.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tạo patient mới
 * @param {number} userId - ID của user
 * @param {string} name - Tên bệnh nhân
 * @param {number} age - Tuổi
 * @param {string} gender - Giới tính
 * @param {string} address - Địa chỉ
 * @returns {Promise<number>} ID của patient mới tạo
 */
const createPatient = async (userId, name, age, gender, address = '') => {
  try {
    const [result] = await db.execute(
      'INSERT INTO patients (user_id, name, age, gender, address) VALUES (?, ?, ?, ?, ?)',
      [userId, name, age, gender, address]
    );

    logger.info(`Tạo patient thành công: ${name} (ID: ${result.insertId})`);
    return result.insertId;
  } catch (err) {
    logger.error(`Lỗi tạo patient ${name}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy patient theo ID
 * @param {number} patientId - ID của patient
 * @returns {Promise<Object|null>} Thông tin patient hoặc null
 */
const getPatientById = async (patientId) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, u.username, u.email, u.role 
       FROM patients p 
       JOIN users u ON p.user_id = u.user_id 
       WHERE p.patient_id = ?`,
      [patientId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy patient với ID: ${patientId}`);
      return null;
    }

    logger.info(`Lấy thông tin patient thành công: ${rows[0].name}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy patient theo ID ${patientId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy patient theo user ID
 * @param {number} userId - ID của user
 * @returns {Promise<Object|null>} Thông tin patient hoặc null
 */
const getPatientByUserId = async (userId) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, u.username, u.email, u.role 
       FROM patients p 
       JOIN users u ON p.user_id = u.user_id 
       WHERE p.user_id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy patient với user ID: ${userId}`);
      return null;
    }

    logger.info(`Lấy thông tin patient thành công: ${rows[0].name}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy patient theo user ID ${userId}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật thông tin patient
 * @param {number} patientId - ID của patient
 * @param {Object} updateData - Dữ liệu cần cập nhật
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updatePatient = async (patientId, updateData) => {
  try {
    const allowedFields = ['name', 'age', 'gender', 'address'];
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
      logger.warn(`Không có field nào được cập nhật cho patient ${patientId}`);
      return false;
    }

    values.push(patientId);
    const [result] = await db.execute(
      `UPDATE patients SET ${fields.join(', ')} WHERE patient_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy patient để cập nhật: ${patientId}`);
      return false;
    }

    logger.info(`Cập nhật patient thành công: ${patientId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật patient ${patientId}: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa patient
 * @param {number} patientId - ID của patient
 * @returns {Promise<boolean>} Kết quả xóa
 */
const deletePatient = async (patientId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM patients WHERE patient_id = ?',
      [patientId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy patient để xóa: ${patientId}`);
      return false;
    }

    logger.info(`Xóa patient thành công: ${patientId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi xóa patient ${patientId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy tất cả patients với phân trang
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @param {string} search - Tìm kiếm theo tên (optional)
 * @returns {Promise<Object>} Danh sách patients và thông tin phân trang
 */
const getAllPatients = async (page = 1, limit = 10, search = null) => {
  try {
    const offset = Math.floor(Math.floor((page - 1) * limit));
    let whereClause = '';
    let queryParams = [];

    if (search) {
      whereClause = 'WHERE p.name LIKE ? OR u.username LIKE ?';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    // Lấy tổng số records
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total 
       FROM patients p 
       JOIN users u ON p.user_id = u.user_id 
       ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Lấy danh sách patients
    const [rows] = await db.execute(
      `SELECT p.*, u.username, u.email, u.role 
       FROM patients p 
       JOIN users u ON p.user_id = u.user_id 
       ${whereClause} 
       ORDER BY p.patient_id DESC 
       LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`,
      queryParams
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy danh sách patients thành công: ${rows.length} patients (trang ${page}/${totalPages})`);

    return {
      patients: rows,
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
    logger.error(`Lỗi lấy danh sách patients: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê patients
 * @returns {Promise<Object>} Thống kê patients
 */
const getPatientStats = async () => {
  try {
    // Tổng số patients
    const [totalResult] = await db.execute('SELECT COUNT(*) as total FROM patients');
    const total = totalResult[0].total;

    // Thống kê theo giới tính
    const [genderResult] = await db.execute(
      'SELECT gender, COUNT(*) as count FROM patients GROUP BY gender'
    );

    // Thống kê theo độ tuổi
    const [ageResult] = await db.execute(`
      SELECT 
        CASE 
          WHEN age < 18 THEN 'Dưới 18'
          WHEN age BETWEEN 18 AND 30 THEN '18-30'
          WHEN age BETWEEN 31 AND 50 THEN '31-50'
          WHEN age BETWEEN 51 AND 70 THEN '51-70'
          ELSE 'Trên 70'
        END as age_group,
        COUNT(*) as count
      FROM patients 
      GROUP BY age_group
      ORDER BY 
        CASE age_group
          WHEN 'Dưới 18' THEN 1
          WHEN '18-30' THEN 2
          WHEN '31-50' THEN 3
          WHEN '51-70' THEN 4
          WHEN 'Trên 70' THEN 5
        END
    `);

    logger.info('Lấy thống kê patients thành công');

    return {
      total,
      byGender: genderResult,
      byAge: ageResult
    };
  } catch (err) {
    logger.error(`Lỗi lấy thống kê patients: ${err.message}`);
    throw err;
  }
};

/**
 * Tìm kiếm patients
 * @param {string} searchTerm - Từ khóa tìm kiếm
 * @param {number} limit - Giới hạn kết quả
 * @returns {Promise<Array>} Danh sách patients tìm được
 */
const searchPatients = async (searchTerm, limit = 20) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, u.username, u.email 
       FROM patients p 
       JOIN users u ON p.user_id = u.user_id 
       WHERE p.name LIKE ? OR u.username LIKE ? OR u.email LIKE ?
       ORDER BY p.name ASC
       LIMIT ?`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, limit]
    );

    logger.info(`Tìm kiếm patients thành công: ${rows.length} kết quả cho "${searchTerm}"`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi tìm kiếm patients: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createPatient,
  getPatientById,
  getPatientByUserId,
  updatePatient,
  deletePatient,
  getAllPatients,
  getPatientStats,
  searchPatients
};
