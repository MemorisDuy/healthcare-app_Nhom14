const db = require('../config/database');
const winston = require('winston');

// Tạo logger cho doctor model
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/doctor.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tạo doctor mới
 * @param {string} name - Tên bác sĩ
 * @param {string} specialization - Chuyên khoa
 * @param {string} contact - Số điện thoại liên hệ
 * @returns {Promise<number>} ID của doctor mới tạo
 */
const createDoctor = async (name, specialization, contact) => {
  try {
    const [result] = await db.execute(
      'INSERT INTO doctors (name, specialization, contact) VALUES (?, ?, ?)',
      [name, specialization, contact]
    );

    logger.info(`Tạo doctor thành công: ${name} (ID: ${result.insertId})`);
    return result.insertId;
  } catch (err) {
    logger.error(`Lỗi tạo doctor ${name}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy doctor theo ID
 * @param {number} doctorId - ID của doctor
 * @returns {Promise<Object|null>} Thông tin doctor hoặc null
 */
const getDoctorById = async (doctorId) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM doctors WHERE doctor_id = ?',
      [doctorId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy doctor với ID: ${doctorId}`);
      return null;
    }

    logger.info(`Lấy thông tin doctor thành công: ${rows[0].name}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy doctor theo ID ${doctorId}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật thông tin doctor
 * @param {number} doctorId - ID của doctor
 * @param {Object} updateData - Dữ liệu cần cập nhật
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updateDoctor = async (doctorId, updateData) => {
  try {
    const allowedFields = ['name', 'specialization', 'contact'];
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
      logger.warn(`Không có field nào được cập nhật cho doctor ${doctorId}`);
      return false;
    }

    values.push(doctorId);
    const [result] = await db.execute(
      `UPDATE doctors SET ${fields.join(', ')} WHERE doctor_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy doctor để cập nhật: ${doctorId}`);
      return false;
    }

    logger.info(`Cập nhật doctor thành công: ${doctorId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật doctor ${doctorId}: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa doctor
 * @param {number} doctorId - ID của doctor
 * @returns {Promise<boolean>} Kết quả xóa
 */
const deleteDoctor = async (doctorId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM doctors WHERE doctor_id = ?',
      [doctorId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy doctor để xóa: ${doctorId}`);
      return false;
    }

    logger.info(`Xóa doctor thành công: ${doctorId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi xóa doctor ${doctorId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy tất cả doctors với phân trang
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @param {string} specialization - Lọc theo chuyên khoa (optional)
 * @param {string} search - Tìm kiếm theo tên (optional)
 * @returns {Promise<Object>} Danh sách doctors và thông tin phân trang
 */
const getAllDoctors = async (page = 1, limit = 10, specialization = null, search = null) => {
  try {
    const offset = (page - 1) * limit;
    let whereClause = '';
    let queryParams = [];
    const conditions = [];

    if (specialization) {
      conditions.push('specialization = ?');
      queryParams.push(specialization);
    }

    if (search) {
      conditions.push('name LIKE ?');
      queryParams.push(`%${search}%`);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    // Lấy tổng số records
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM doctors ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Lấy danh sách doctors
    const [rows] = await db.execute(
      `SELECT * FROM doctors ${whereClause} ORDER BY doctor_id DESC LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy danh sách doctors thành công: ${rows.length} doctors (trang ${page}/${totalPages})`);

    return {
      doctors: rows,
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
    logger.error(`Lỗi lấy danh sách doctors: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy danh sách chuyên khoa
 * @returns {Promise<Array>} Danh sách chuyên khoa
 */
const getSpecializations = async () => {
  try {
    const [rows] = await db.execute(
      'SELECT DISTINCT specialization FROM doctors WHERE specialization IS NOT NULL ORDER BY specialization'
    );

    const specializations = rows.map(row => row.specialization);
    logger.info(`Lấy danh sách chuyên khoa thành công: ${specializations.length} chuyên khoa`);
    return specializations;
  } catch (err) {
    logger.error(`Lỗi lấy danh sách chuyên khoa: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê doctors
 * @returns {Promise<Object>} Thống kê doctors
 */
const getDoctorStats = async () => {
  try {
    // Tổng số doctors
    const [totalResult] = await db.execute('SELECT COUNT(*) as total FROM doctors');
    const total = totalResult[0].total;

    // Thống kê theo chuyên khoa
    const [specializationResult] = await db.execute(
      'SELECT specialization, COUNT(*) as count FROM doctors GROUP BY specialization ORDER BY count DESC'
    );

    logger.info('Lấy thống kê doctors thành công');

    return {
      total,
      bySpecialization: specializationResult
    };
  } catch (err) {
    logger.error(`Lỗi lấy thống kê doctors: ${err.message}`);
    throw err;
  }
};

/**
 * Tìm kiếm doctors
 * @param {string} searchTerm - Từ khóa tìm kiếm
 * @param {number} limit - Giới hạn kết quả
 * @returns {Promise<Array>} Danh sách doctors tìm được
 */
const searchDoctors = async (searchTerm, limit = 20) => {
  try {
    const [rows] = await db.execute(
      `SELECT * FROM doctors 
       WHERE name LIKE ? OR specialization LIKE ? OR contact LIKE ?
       ORDER BY name ASC
       LIMIT ?`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, limit]
    );

    logger.info(`Tìm kiếm doctors thành công: ${rows.length} kết quả cho "${searchTerm}"`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi tìm kiếm doctors: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy doctors theo chuyên khoa
 * @param {string} specialization - Chuyên khoa
 * @returns {Promise<Array>} Danh sách doctors
 */
const getDoctorsBySpecialization = async (specialization) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM doctors WHERE specialization = ? ORDER BY name ASC',
      [specialization]
    );

    logger.info(`Lấy doctors theo chuyên khoa thành công: ${rows.length} doctors cho "${specialization}"`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy doctors theo chuyên khoa ${specialization}: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createDoctor,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  getAllDoctors,
  getSpecializations,
  getDoctorStats,
  searchDoctors,
  getDoctorsBySpecialization
};