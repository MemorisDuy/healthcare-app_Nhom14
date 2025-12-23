const db = require('../config/database');
const winston = require('winston');

// Create logger for appointment model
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
 * Create new appointment
 * @param {number} patientId - Patient ID
 * @param {number} doctorId - Doctor ID
 * @param {Date} dateTime - Appointment date and time
 * @param {string} status - Status (pending, confirmed, cancelled)
 * @param {string} patientEmail - Patient contact email
 * @param {string} patientPhone - Patient contact phone
 * @param {string} location - Selected clinic location
 * @returns {Promise<number>} ID of newly created appointment
 */
const createAppointment = async (patientId, doctorId, dateTime, status = 'pending', patientEmail = null, patientPhone = null, location = null) => {
  try {
    const [result] = await db.execute(
      'INSERT INTO appointments (patient_id, doctor_id, date_time, status, patient_email, patient_phone, location) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [patientId, doctorId, dateTime, status, patientEmail, patientPhone, location]
    );

    logger.info(`Appointment created successfully: Patient ${patientId} - Doctor ${doctorId} (ID: ${result.insertId}) - Location: ${location} - Contact: ${patientEmail}, ${patientPhone}`);
    return result.insertId;
  } catch (err) {
    logger.error(`Error creating appointment: ${err.message}`);
    throw err;
  }
};

/**
 * Get appointment by ID
 * @param {number} appointmentId - Appointment ID
 * @returns {Promise<Object|null>} Appointment information or null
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
      logger.warn(`Appointment not found with ID: ${appointmentId}`);
      return null;
    }

    logger.info(`Appointment information retrieved successfully: ${appointmentId}`);
    return rows[0];
  } catch (err) {
    logger.error(`Error getting appointment by ID ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Update appointment status
 * @param {number} appointmentId - Appointment ID
 * @param {string} status - New status
 * @returns {Promise<boolean>} Update result
 */
const updateAppointmentStatus = async (appointmentId, status) => {
  try {
    const [result] = await db.execute(
      'UPDATE appointments SET status = ? WHERE appointment_id = ?',
      [status, appointmentId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Appointment not found to update: ${appointmentId}`);
      return false;
    }

    logger.info(`Appointment status updated successfully: ${appointmentId} -> ${status}`);
    return true;
  } catch (err) {
    logger.error(`Error updating appointment ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Update appointment information
 * @param {number} appointmentId - Appointment ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<boolean>} Update result
 */
const updateAppointment = async (appointmentId, updateData) => {
  try {
    const allowedFields = ['patient_id', 'doctor_id', 'date_time', 'status'];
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
      logger.warn(`No fields to update for appointment ${appointmentId}`);
      return false;
    }

    values.push(appointmentId);
    const [result] = await db.execute(
      `UPDATE appointments SET ${fields.join(', ')} WHERE appointment_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Appointment not found to update: ${appointmentId}`);
      return false;
    }

    logger.info(`Appointment updated successfully: ${appointmentId}`);
    return true;
  } catch (err) {
    logger.error(`Error updating appointment ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Delete appointment
 * @param {number} appointmentId - Appointment ID
 * @returns {Promise<boolean>} Delete result
 */
const deleteAppointment = async (appointmentId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM appointments WHERE appointment_id = ?',
      [appointmentId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Appointment not found to delete: ${appointmentId}`);
      return false;
    }

    logger.info(`Appointment deleted successfully: ${appointmentId}`);
    return true;
  } catch (err) {
    logger.error(`Error deleting appointment ${appointmentId}: ${err.message}`);
    throw err;
  }
};

/**
 * Get patient appointments
 * @param {number} patientId - Patient ID
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {Promise<Object>} Appointments list and pagination info
 */
const getAppointmentsByPatient = async (patientId, page = 1, limit = 10) => {
  try {
    // Validate and sanitize parameters
    const safePage = Math.max(1, parseInt(page) || 1);
    const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const safeOffset = Math.floor(Math.floor((safePage - 1) * safeLimit));

    // Get total records count
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM appointments WHERE patient_id = ?',
      [patientId]
    );
    const total = countResult[0].total;

    // Get appointments list
    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       WHERE a.patient_id = ?
       ORDER BY a.date_time DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      [patientId]
    );

    const totalPages = Math.ceil(total / safeLimit);

    logger.info(`Patient appointments retrieved successfully: ${rows.length} appointments (page ${safePage}/${totalPages})`);

    return {
      appointments: rows,
      pagination: {
        currentPage: safePage,
        totalPages,
        totalItems: total,
        itemsPerPage: safeLimit,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1
      }
    };
  } catch (err) {
    logger.error(`Error getting patient appointments ${patientId}: ${err.message}`);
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
    const safePage = Math.max(1, parseInt(page) || 1);
    const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const safeOffset = Math.floor(Math.floor((safePage - 1) * safeLimit));

    // Get total records count
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM appointments WHERE doctor_id = ?',
      [doctorId]
    );
    const total = countResult[0].total;

    // Get appointments list
    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       WHERE a.doctor_id = ?
       ORDER BY a.date_time DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      [doctorId]
    );

    const totalPages = Math.ceil(total / safeLimit);

    logger.info(`Doctor appointments retrieved successfully: ${rows.length} appointments (page ${safePage}/${totalPages})`);

    return {
      appointments: rows,
      pagination: {
        currentPage: safePage,
        totalPages,
        totalItems: total,
        itemsPerPage: safeLimit,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1
      }
    };
  } catch (err) {
    logger.error(`Error getting doctor appointments ${doctorId}: ${err.message}`);
    throw err;
  }
};

/**
 * Get appointments by time range
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {string} status - Filter by status (optional)
 * @param {string} search - Search by patient/doctor name (optional)
 * @returns {Promise<Object>} Appointments list and pagination info
 */
const getAllAppointments = async (page = 1, limit = 10, status = null, search = null) => {
  try {
    const safePage = Math.max(1, parseInt(page) || 1);
    const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const safeOffset = Math.floor(Math.floor((safePage - 1) * safeLimit));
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

    // Get total records count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total 
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Get appointments list
    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name, d.specialization
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.patient_id
       LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
       ${whereClause}
       ORDER BY a.date_time DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      queryParams
    );

    const totalPages = Math.ceil(total / safeLimit);

    logger.info(`Appointments list retrieved successfully: ${rows.length} appointments (page ${safePage}/${totalPages})`);

    return {
      appointments: rows,
      pagination: {
        currentPage: safePage,
        totalPages,
        totalItems: total,
        itemsPerPage: safeLimit,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1
      }
    };
  } catch (err) {
    logger.error(`Error getting appointments list: ${err.message}`);
    throw err;
  }
};

/**
 * Get appointments by date
 * @param {Date} date - Date to get
 * @param {number} doctorId - Doctor ID (optional)
 * @returns {Promise<Array>} Appointments list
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

    logger.info(`Appointments by date retrieved successfully: ${rows.length} appointments for ${date.toDateString()}`);
    return rows;
  } catch (err) {
    logger.error(`Error getting appointments by date: ${err.message}`);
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

    logger.info('Appointments statistics retrieved successfully');

    return {
      total,
      byStatus: statusResult,
      monthly: monthlyResult
    };
  } catch (err) {
    logger.error(`Error getting appointments statistics: ${err.message}`);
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
      logger.warn(`Appointment conflict detected for doctor ${doctorId} at ${dateTime}`);
    }

    return hasConflict;
  } catch (err) {
    logger.error(`Error checking appointment conflict: ${err.message}`);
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
    
    logger.info(`Appointments for user ${userId} (${userRole}) retrieved successfully: ${rows.length} appointments`);
    return rows;
  } catch (err) {
    logger.error(`Error getting appointments by user: ${err.message}`);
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
    
    logger.info(`Appointments statistics for user ${userId} (${userRole}) retrieved successfully`);
    return rows[0];
  } catch (err) {
    logger.error(`Error getting appointments statistics by user: ${err.message}`);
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