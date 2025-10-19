const db = require('../config/database');
const winston = require('winston');

// Tạo logger cho prediction model
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/prediction.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tạo prediction mới
 * @param {number} patientId - ID của patient
 * @param {string} symptoms - Triệu chứng
 * @param {number} predictedDiseaseId - ID của bệnh dự đoán (optional)
 * @returns {Promise<number>} ID của prediction mới tạo
 */
const createPrediction = async (patientId, symptoms, predictedDiseaseId = null) => {
  try {
    const [result] = await db.execute(
      'INSERT INTO predictions (patient_id, symptoms, predicted_disease_id) VALUES (?, ?, ?)',
      [patientId, symptoms, predictedDiseaseId]
    );

    logger.info(`Tạo prediction thành công: Patient ${patientId} - Symptoms: ${symptoms.substring(0, 50)}... (ID: ${result.insertId})`);
    return result.insertId;
  } catch (err) {
    logger.error(`Lỗi tạo prediction: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy prediction theo ID
 * @param {number} predictionId - ID của prediction
 * @returns {Promise<Object|null>} Thông tin prediction hoặc null
 */
const getPredictionById = async (predictionId) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, pt.name as patient_name, d.name as predicted_disease, d.description, d.treatment
       FROM predictions p
       LEFT JOIN patients pt ON p.patient_id = pt.patient_id
       LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
       WHERE p.pred_id = ?`,
      [predictionId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy prediction với ID: ${predictionId}`);
      return null;
    }

    logger.info(`Lấy thông tin prediction thành công: ${predictionId}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy prediction theo ID ${predictionId}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật prediction
 * @param {number} predictionId - ID của prediction
 * @param {Object} updateData - Dữ liệu cần cập nhật
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updatePrediction = async (predictionId, updateData) => {
  try {
    const allowedFields = ['symptoms', 'predicted_disease_id'];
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
      logger.warn(`Không có field nào được cập nhật cho prediction ${predictionId}`);
      return false;
    }

    values.push(predictionId);
    const [result] = await db.execute(
      `UPDATE predictions SET ${fields.join(', ')} WHERE pred_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy prediction để cập nhật: ${predictionId}`);
      return false;
    }

    logger.info(`Cập nhật prediction thành công: ${predictionId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật prediction ${predictionId}: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa prediction
 * @param {number} predictionId - ID của prediction
 * @returns {Promise<boolean>} Kết quả xóa
 */
const deletePrediction = async (predictionId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM predictions WHERE pred_id = ?',
      [predictionId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy prediction để xóa: ${predictionId}`);
      return false;
    }

    logger.info(`Xóa prediction thành công: ${predictionId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi xóa prediction ${predictionId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy predictions của patient
 * @param {number} patientId - ID của patient
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @returns {Promise<Object>} Danh sách predictions và thông tin phân trang
 */
const getPredictionsByPatient = async (patientId, page = 1, limit = 10) => {
  try {
    const offset = (page - 1) * limit;
    
    // Validate và sanitize parameters
    const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const safeOffset = Math.max(0, parseInt(offset) || 0);

    // Lấy tổng số records
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM predictions WHERE patient_id = ?',
      [patientId]
    );
    const total = countResult[0].total;

    // Lấy danh sách predictions - sử dụng template string cho LIMIT/OFFSET
    const [rows] = await db.execute(
      `SELECT p.*, pt.name as patient_name, d.name as predicted_disease, d.description, d.treatment
       FROM predictions p
       LEFT JOIN patients pt ON p.patient_id = pt.patient_id
       LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
       WHERE p.patient_id = ?
       ORDER BY p.date DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      [patientId]
    );

    const totalPages = Math.ceil(total / safeLimit);

    logger.info(`Lấy predictions của patient thành công: ${rows.length} predictions (trang ${page}/${totalPages})`);

    return {
      predictions: rows,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: safeLimit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    };
  } catch (err) {
    logger.error(`Lỗi lấy predictions của patient ${patientId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy tất cả predictions với phân trang
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @param {string} search - Tìm kiếm theo triệu chứng hoặc tên bệnh (optional)
 * @returns {Promise<Object>} Danh sách predictions và thông tin phân trang
 */
const getAllPredictions = async (page = 1, limit = 10, search = null) => {
  try {
    const offset = (page - 1) * limit;
    
    // Validate và sanitize parameters
    const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const safeOffset = Math.max(0, parseInt(offset) || 0);
    
    let whereClause = '';
    let queryParams = [];

    if (search) {
      whereClause = 'WHERE p.symptoms LIKE ? OR d.name LIKE ? OR pt.name LIKE ?';
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Lấy tổng số records
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total 
       FROM predictions p
       LEFT JOIN patients pt ON p.patient_id = pt.patient_id
       LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
       ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Lấy danh sách predictions - sử dụng template string cho LIMIT/OFFSET
    const [rows] = await db.execute(
      `SELECT p.*, pt.name as patient_name, d.name as predicted_disease, d.description, d.treatment
       FROM predictions p
       LEFT JOIN patients pt ON p.patient_id = pt.patient_id
       LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
       ${whereClause}
       ORDER BY p.date DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      queryParams
    );

    const totalPages = Math.ceil(total / safeLimit);

    logger.info(`Lấy danh sách predictions thành công: ${rows.length} predictions (trang ${page}/${totalPages})`);

    return {
      predictions: rows,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: safeLimit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    };
  } catch (err) {
    logger.error(`Lỗi lấy danh sách predictions: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy predictions theo khoảng thời gian
 * @param {Date} startDate - Ngày bắt đầu
 * @param {Date} endDate - Ngày kết thúc
 * @returns {Promise<Array>} Danh sách predictions
 */
const getPredictionsByDateRange = async (startDate, endDate) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, pt.name as patient_name, d.name as predicted_disease, d.description, d.treatment
       FROM predictions p
       LEFT JOIN patients pt ON p.patient_id = pt.patient_id
       LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
       WHERE p.date BETWEEN ? AND ?
       ORDER BY p.date DESC`,
      [startDate, endDate]
    );

    logger.info(`Lấy predictions theo khoảng thời gian thành công: ${rows.length} predictions từ ${startDate.toDateString()} đến ${endDate.toDateString()}`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy predictions theo khoảng thời gian: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê predictions
 * @returns {Promise<Object>} Thống kê predictions
 */
const getPredictionStats = async () => {
  try {
    // Tổng số predictions
    const [totalResult] = await db.execute('SELECT COUNT(*) as total FROM predictions');
    const total = totalResult[0].total;

    // Thống kê theo bệnh dự đoán
    const [diseaseResult] = await db.execute(`
      SELECT d.name as disease_name, COUNT(*) as count
      FROM predictions p
      LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
      WHERE p.predicted_disease_id IS NOT NULL
      GROUP BY p.predicted_disease_id, d.name
      ORDER BY count DESC
      LIMIT 10
    `);

    // Thống kê theo tháng (6 tháng gần nhất)
    const [monthlyResult] = await db.execute(`
      SELECT 
        DATE_FORMAT(date, '%Y-%m') as month,
        COUNT(*) as count
      FROM predictions 
      WHERE date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY month
      ORDER BY month DESC
    `);

    // Thống kê triệu chứng phổ biến
    const [symptomsResult] = await db.execute(`
      SELECT symptoms, COUNT(*) as count
      FROM predictions
      GROUP BY symptoms
      ORDER BY count DESC
      LIMIT 10
    `);

    logger.info('Lấy thống kê predictions thành công');

    return {
      total,
      byDisease: diseaseResult,
      monthly: monthlyResult,
      commonSymptoms: symptomsResult
    };
  } catch (err) {
    logger.error(`Lỗi lấy thống kê predictions: ${err.message}`);
    throw err;
  }
};

/**
 * Tìm kiếm predictions
 * @param {string} searchTerm - Từ khóa tìm kiếm
 * @param {number} limit - Giới hạn kết quả
 * @returns {Promise<Array>} Danh sách predictions tìm được
 */
const searchPredictions = async (searchTerm, limit = 20) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, pt.name as patient_name, d.name as predicted_disease, d.description, d.treatment
       FROM predictions p
       LEFT JOIN patients pt ON p.patient_id = pt.patient_id
       LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
       WHERE p.symptoms LIKE ? OR d.name LIKE ? OR pt.name LIKE ?
       ORDER BY p.date DESC
       LIMIT ?`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, limit]
    );

    logger.info(`Tìm kiếm predictions thành công: ${rows.length} kết quả cho "${searchTerm}"`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi tìm kiếm predictions: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy predictions gần đây
 * @param {number} limit - Số lượng predictions
 * @returns {Promise<Array>} Danh sách predictions gần đây
 */
const getRecentPredictions = async (limit = 10) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, pt.name as patient_name, d.name as predicted_disease, d.description, d.treatment
       FROM predictions p
       LEFT JOIN patients pt ON p.patient_id = pt.patient_id
       LEFT JOIN diseases d ON p.predicted_disease_id = d.disease_id
       ORDER BY p.date DESC
       LIMIT ?`,
      [limit]
    );

    logger.info(`Lấy predictions gần đây thành công: ${rows.length} predictions`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy predictions gần đây: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createPrediction,
  getPredictionById,
  updatePrediction,
  deletePrediction,
  getPredictionsByPatient,
  getAllPredictions,
  getPredictionsByDateRange,
  getPredictionStats,
  searchPredictions,
  getRecentPredictions
};