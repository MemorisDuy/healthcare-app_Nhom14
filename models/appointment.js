const db = require('../config/database');
const winston = require('winston');

// Tạo logger cho appointment model
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/appointment.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tạo appointment mới
 * @param {number} patientId - ID của patient
 * @param {number} doctorId - ID của doctor
 * @param {Date} dateTime - Ngày giờ hẹn
 * @param {string} status - Trạng thái (pending, confirmed, cancelled)
 * @param {string} patientEmail - Email liên hệ của bệnh nhân
 * @param {string} patientPhone - Số điện thoại liên hệ của bệnh nhân
 * @param {string} location - Địa điểm khám bệnh đã chọn
 * @returns {Promise<number>} ID của appointment mới tạo
 */
const createAppointment = async (patientId, doctorId, dateTime, status = 'pending', patientEmail = null, patientPhone = null, location = null) => {
  try {
    const [result] = await db.execute(
      'INSERT INTO appointments (patient_id, doctor_id, date_time, status, patient_email, patient_phone, location) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [patientId, doctorId, dateTime, status, patientEmail, patientPhone, location]
    );

    logger.info(`Tạo appointment thành công: Patient ${patientId} - Doctor ${doctorId} (ID: ${result.insertId}) - Location: ${location} - Contact: ${patientEmail}, ${patientPhone}`);
    return result.insertId;
  } catch (err) {
    logger.error(`Lỗi tạo appointment: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy appointment theo ID
 * @param {number} appointmentId - ID của appointment
 * @returns {Promise<Object|null>} Thông tin appointment hoặc null
 */
const getAppointmentById = async (appointmentId) => {
  try {
    const [rows] = await db.execute(
      `SELECT a.*, 
              p.name as patient_name, 
              p.user_id as patient_user_id,
              d.name as doctor_name, 
              d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       WHERE a.appointment_id = ?`,
      [appointmentId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy appointment với ID: ${appointmentId}`);
      return null;
    }

    logger.info(`Lấy thông tin appointment thành công: ${appointmentId}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy appointment theo ID ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật trạng thái appointment
 * @param {number} appointmentId - ID của appointment
 * @param {string} status - Trạng thái mới
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updateAppointmentStatus = async (appointmentId, status) => {
  try {
    const [result] = await db.execute(
      'UPDATE appointments SET status = ? WHERE appointment_id = ?',
      [status, appointmentId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy appointment để cập nhật: ${appointmentId}`);
      return false;
    }

    logger.info(`Cập nhật trạng thái appointment thành công: ${appointmentId} -> ${status}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật appointment ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật thông tin appointment
 * @param {number} appointmentId - ID của appointment
 * @param {Object} updateData - Dữ liệu cần cập nhật
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updateAppointment = async (appointmentId, updateData) => {
  try {
    const allowedFields = ['patient_id', 'doctor_id', 'date_time', 'status'];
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
      logger.warn(`Không có field nào được cập nhật cho appointment ${appointmentId}`);
      return false;
    }

    values.push(appointmentId);
    const [result] = await db.execute(
      `UPDATE appointments SET ${fields.join(', ')} WHERE appointment_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy appointment để cập nhật: ${appointmentId}`);
      return false;
    }

    logger.info(`Cập nhật appointment thành công: ${appointmentId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật appointment ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa appointment
 * @param {number} appointmentId - ID của appointment
 * @returns {Promise<boolean>} Kết quả xóa
 */
const deleteAppointment = async (appointmentId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM appointments WHERE appointment_id = ?',
      [appointmentId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy appointment để xóa: ${appointmentId}`);
      return false;
    }

    logger.info(`Xóa appointment thành công: ${appointmentId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi xóa appointment ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy appointments của patient
 * @param {number} patientId - ID của patient
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @returns {Promise<Object>} Danh sách appointments và thông tin phân trang
 */
const getAppointmentsByPatient = async (patientId, page = 1, limit = 10) => {
  try {
    const offset = (page - 1) * limit;

    // Lấy tổng số records
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM appointments WHERE patient_id = ?',
      [patientId]
    );
    const total = countResult[0].total;

    // Lấy danh sách appointments
    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       WHERE a.patient_id = ?
       ORDER BY a.date_time DESC
       LIMIT ? OFFSET ?`,
      [patientId, limit, offset]
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy appointments của patient thành công: ${rows.length} appointments (trang ${page}/${totalPages})`);

    return {
      appointments: rows,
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
    logger.error(`Lỗi lấy appointments của patient ${patientId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy appointments của doctor
 * @param {number} doctorId - ID của doctor
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @returns {Promise<Object>} Danh sách appointments và thông tin phân trang
 */
const getAppointmentsByDoctor = async (doctorId, page = 1, limit = 10) => {
  try {
    const offset = (page - 1) * limit;

    // Lấy tổng số records
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM appointments WHERE doctor_id = ?',
      [doctorId]
    );
    const total = countResult[0].total;

    // Lấy danh sách appointments
    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       WHERE a.doctor_id = ?
       ORDER BY a.date_time DESC
       LIMIT ? OFFSET ?`,
      [doctorId, limit, offset]
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy appointments của doctor thành công: ${rows.length} appointments (trang ${page}/${totalPages})`);

    return {
      appointments: rows,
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
    logger.error(`Lỗi lấy appointments của doctor ${doctorId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy tất cả appointments với phân trang
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @param {string} status - Lọc theo trạng thái (optional)
 * @param {string} search - Tìm kiếm theo tên patient/doctor (optional)
 * @returns {Promise<Object>} Danh sách appointments và thông tin phân trang
 */
const getAllAppointments = async (page = 1, limit = 10, status = null, search = null) => {
  try {
    const offset = (page - 1) * limit;
    let whereClause = '';
    let queryParams = [];
    const conditions = [];

    if (status) {
      conditions.push('a.status = ?');
      queryParams.push(status);
    }

    if (search) {
      conditions.push('(p.name LIKE ? OR d.name LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    // Lấy tổng số records
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total 
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Lấy danh sách appointments
    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       ${whereClause}
       ORDER BY a.date_time DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy danh sách appointments thành công: ${rows.length} appointments (trang ${page}/${totalPages})`);

    return {
      appointments: rows,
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
    logger.error(`Lỗi lấy danh sách appointments: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy appointments theo ngày
 * @param {Date} date - Ngày cần lấy
 * @param {number} doctorId - ID của doctor (optional)
 * @returns {Promise<Array>} Danh sách appointments
 */
const getAppointmentsByDate = async (date, doctorId = null) => {
  try {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    let whereClause = 'WHERE a.date_time BETWEEN ? AND ?';
    let queryParams = [startDate, endDate];

    if (doctorId) {
      whereClause += ' AND a.doctor_id = ?';
      queryParams.push(doctorId);
    }

    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       ${whereClause}
       ORDER BY a.date_time ASC`,
      queryParams
    );

    logger.info(`Lấy appointments theo ngày thành công: ${rows.length} appointments cho ngày ${date.toDateString()}`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy appointments theo ngày: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê appointments
 * @returns {Promise<Object>} Thống kê appointments
 */
const getAppointmentStats = async () => {
  try {
    // Tổng số appointments
    const [totalResult] = await db.execute('SELECT COUNT(*) as total FROM appointments');
    const total = totalResult[0].total;

    // Thống kê theo trạng thái
    const [statusResult] = await db.execute(
      'SELECT status, COUNT(*) as count FROM appointments GROUP BY status'
    );

    // Thống kê theo tháng (6 tháng gần nhất)
    const [monthlyResult] = await db.execute(`
      SELECT 
        DATE_FORMAT(date_time, '%Y-%m') as month,
        COUNT(*) as count
      FROM appointments 
      WHERE date_time >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY month
      ORDER BY month DESC
    `);

    logger.info('Lấy thống kê appointments thành công');

    return {
      total,
      byStatus: statusResult,
      monthly: monthlyResult
    };
  } catch (err) {
    logger.error(`Lỗi lấy thống kê appointments: ${err.message}`);
    throw err;
  }
};

/**
 * Kiểm tra xung đột lịch hẹn
 * @param {number} doctorId - ID của doctor
 * @param {Date} dateTime - Ngày giờ hẹn
 * @param {number} excludeAppointmentId - ID appointment cần loại trừ (khi update)
 * @returns {Promise<boolean>} True nếu có xung đột
 */
const hasAppointmentConflict = async (doctorId, dateTime, excludeAppointmentId = null) => {
  try {
    const startTime = new Date(dateTime);
    startTime.setMinutes(startTime.getMinutes() - 30); // 30 phút trước
    
    const endTime = new Date(dateTime);
    endTime.setMinutes(endTime.getMinutes() + 30); // 30 phút sau

    let whereClause = 'WHERE doctor_id = ? AND date_time BETWEEN ? AND ? AND status != "cancelled"';
    let queryParams = [doctorId, startTime, endTime];

    if (excludeAppointmentId) {
      whereClause += ' AND appointment_id != ?';
      queryParams.push(excludeAppointmentId);
    }

    const [rows] = await db.execute(
      `SELECT appointment_id FROM appointments ${whereClause}`,
      queryParams
    );

    const hasConflict = rows.length > 0;
    if (hasConflict) {
      logger.warn(`Phát hiện xung đột lịch hẹn cho doctor ${doctorId} tại ${dateTime}`);
    }

    return hasConflict;
  } catch (err) {
    logger.error(`Lỗi kiểm tra xung đột lịch hẹn: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy appointments theo user ID và role
 * @param {number} userId - ID của user
 * @param {string} userRole - Role của user (patient, doctor, admin)
 * @returns {Promise<Array>} Danh sách appointments
 */
const getAppointmentsByUserId = async (userId, userRole) => {
  try {
    let query = '';
    let params = [];

    if (userRole === 'patient') {
      // Lấy appointments của patient
      query = `
        SELECT a.*, 
               p.name as patient_name, p.address as patient_address,
               d.name as doctor_name, d.specialization, d.contact as doctor_contact, d.address as doctor_address
        FROM appointments a
        JOIN patients p ON a.patient_id = p.patient_id
        JOIN doctors d ON a.doctor_id = d.doctor_id
        WHERE p.user_id = ?
        ORDER BY a.date_time DESC
      `;
      params = [userId];
    } else {
      // Doctor và Admin xem tất cả (vì doctors table không có user_id)
      query = `
        SELECT a.*, 
               p.name as patient_name, p.address as patient_address,
               d.name as doctor_name, d.specialization, d.contact as doctor_contact, d.address as doctor_address
        FROM appointments a
        JOIN patients p ON a.patient_id = p.patient_id
        JOIN doctors d ON a.doctor_id = d.doctor_id
        ORDER BY a.date_time DESC
      `;
    }

    const [rows] = await db.execute(query, params);
    
    logger.info(`Lấy appointments cho user ${userId} (${userRole}) thành công: ${rows.length} appointments`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy appointments theo user: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê appointments theo user ID và role
 * @param {number} userId - ID của user
 * @param {string} userRole - Role của user (patient, doctor, admin)
 * @returns {Promise<Object>} Thống kê appointments
 */
const getAppointmentStatsByUserId = async (userId, userRole) => {
  try {
    let whereClause = '';
    let params = [];

    if (userRole === 'patient') {
      whereClause = 'WHERE p.user_id = ?';
      params = [userId];
    }
    // Doctor và admin xem tất cả (vì doctors table không có user_id)

    const query = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN a.status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN a.status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN a.status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(CASE WHEN a.status = 'completed' THEN 1 ELSE 0 END) as completed
      FROM appointments a
      JOIN patients p ON a.patient_id = p.patient_id
      JOIN doctors d ON a.doctor_id = d.doctor_id
      ${whereClause}
    `;

    const [rows] = await db.execute(query, params);
    
    logger.info(`Lấy thống kê appointments cho user ${userId} (${userRole}) thành công`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy thống kê appointments theo user: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createAppointment,
  getAppointmentById,
  updateAppointmentStatus,
  updateAppointment,
  deleteAppointment,
  getAppointmentsByPatient,
  getAppointmentsByDoctor,
  getAllAppointments,
  getAppointmentsByDate,
  getAppointmentStats,
  hasAppointmentConflict,
  getAppointmentsByUserId,
  getAppointmentStatsByUserId
};