const db = require('../config/database');
const winston = require('winston');

// Tạo logger cho disease model
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/disease.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tạo disease mới
 * @param {string} name - Tên bệnh
 * @param {string} description - Mô tả bệnh
 * @param {string} icdCode - Mã ICD
 * @param {string} treatment - Hướng dẫn điều trị
 * @returns {Promise<number>} ID của disease mới tạo
 */
const createDisease = async (name, description = '', icdCode = '', treatment = '') => {
  try {
    const [result] = await db.execute(
      'INSERT INTO diseases (name, description, icd_code, treatment) VALUES (?, ?, ?, ?)',
      [name, description, icdCode, treatment]
    );

    logger.info(`Tạo disease thành công: ${name} (ID: ${result.insertId})`);
    return result.insertId;
  } catch (err) {
    logger.error(`Lỗi tạo disease ${name}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy disease theo ID
 * @param {number} diseaseId - ID của disease
 * @returns {Promise<Object|null>} Thông tin disease hoặc null
 */
const getDiseaseById = async (diseaseId) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM diseases WHERE disease_id = ?',
      [diseaseId]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy disease với ID: ${diseaseId}`);
      return null;
    }

    logger.info(`Lấy thông tin disease thành công: ${rows[0].name}`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy disease theo ID ${diseaseId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy disease theo ICD code
 * @param {string} icdCode - Mã ICD
 * @returns {Promise<Object|null>} Thông tin disease hoặc null
 */
const getDiseaseByIcdCode = async (icdCode) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM diseases WHERE icd_code = ?',
      [icdCode]
    );

    if (rows.length === 0) {
      logger.warn(`Không tìm thấy disease với ICD code: ${icdCode}`);
      return null;
    }

    logger.info(`Lấy thông tin disease thành công: ${rows[0].name} (ICD: ${icdCode})`);
    return rows[0];
  } catch (err) {
    logger.error(`Lỗi lấy disease theo ICD code ${icdCode}: ${err.message}`);
    throw err;
  }
};

/**
 * Cập nhật thông tin disease
 * @param {number} diseaseId - ID của disease
 * @param {Object} updateData - Dữ liệu cần cập nhật
 * @returns {Promise<boolean>} Kết quả cập nhật
 */
const updateDisease = async (diseaseId, updateData) => {
  try {
    const allowedFields = ['name', 'description', 'icd_code', 'treatment'];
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
      logger.warn(`Không có field nào được cập nhật cho disease ${diseaseId}`);
      return false;
    }

    values.push(diseaseId);
    const [result] = await db.execute(
      `UPDATE diseases SET ${fields.join(', ')} WHERE disease_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy disease để cập nhật: ${diseaseId}`);
      return false;
    }

    logger.info(`Cập nhật disease thành công: ${diseaseId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi cập nhật disease ${diseaseId}: ${err.message}`);
    throw err;
  }
};

/**
 * Xóa disease
 * @param {number} diseaseId - ID của disease
 * @returns {Promise<boolean>} Kết quả xóa
 */
const deleteDisease = async (diseaseId) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM diseases WHERE disease_id = ?',
      [diseaseId]
    );

    if (result.affectedRows === 0) {
      logger.warn(`Không tìm thấy disease để xóa: ${diseaseId}`);
      return false;
    }

    logger.info(`Xóa disease thành công: ${diseaseId}`);
    return true;
  } catch (err) {
    logger.error(`Lỗi xóa disease ${diseaseId}: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy tất cả diseases với phân trang
 * @param {number} page - Trang hiện tại
 * @param {number} limit - Số lượng per page
 * @param {string} search - Tìm kiếm theo tên hoặc ICD code (optional)
 * @returns {Promise<Object>} Danh sách diseases và thông tin phân trang
 */
const getAllDiseases = async (page = 1, limit = 10, search = null) => {
  try {
    const offset = Math.floor(Math.floor((page - 1) * limit));
    let whereClause = '';
    let queryParams = [];

    if (search) {
      whereClause = 'WHERE name LIKE ? OR icd_code LIKE ? OR description LIKE ?';
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Lấy tổng số records
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM diseases ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;

    // Lấy danh sách diseases
    const [rows] = await db.execute(
      `SELECT * FROM diseases ${whereClause} ORDER BY name ASC LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`,
      queryParams
    );

    const totalPages = Math.ceil(total / limit);

    logger.info(`Lấy danh sách diseases thành công: ${rows.length} diseases (trang ${page}/${totalPages})`);

    return {
      diseases: rows,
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
    logger.error(`Lỗi lấy danh sách diseases: ${err.message}`);
    throw err;
  }
};

/**
 * Tìm kiếm diseases
 * @param {string} searchTerm - Từ khóa tìm kiếm
 * @param {number} limit - Giới hạn kết quả
 * @returns {Promise<Array>} Danh sách diseases tìm được
 */
const searchDiseases = async (searchTerm, limit = 20) => {
  try {
    const [rows] = await db.execute(
      `SELECT * FROM diseases 
       WHERE name LIKE ? OR icd_code LIKE ? OR description LIKE ?
       ORDER BY name ASC
       LIMIT ?`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, limit]
    );

    logger.info(`Tìm kiếm diseases thành công: ${rows.length} kết quả cho "${searchTerm}"`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi tìm kiếm diseases: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy danh sách tất cả diseases (không phân trang)
 * @returns {Promise<Array>} Danh sách tất cả diseases
 */
const getAllDiseasesList = async () => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM diseases ORDER BY name ASC'
    );

    logger.info(`Lấy danh sách tất cả diseases thành công: ${rows.length} diseases`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy danh sách tất cả diseases: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy thống kê diseases
 * @returns {Promise<Object>} Thống kê diseases
 */
const getDiseaseStats = async () => {
  try {
    // Tổng số diseases
    const [totalResult] = await db.execute('SELECT COUNT(*) as total FROM diseases');
    const total = totalResult[0].total;

    // Thống kê diseases có ICD code
    const [icdResult] = await db.execute(
      'SELECT COUNT(*) as with_icd FROM diseases WHERE icd_code IS NOT NULL AND icd_code != ""'
    );
    const withIcd = icdResult[0].with_icd;

    // Thống kê diseases có treatment
    const [treatmentResult] = await db.execute(
      'SELECT COUNT(*) as with_treatment FROM diseases WHERE treatment IS NOT NULL AND treatment != ""'
    );
    const withTreatment = treatmentResult[0].with_treatment;

    logger.info('Lấy thống kê diseases thành công');

    return {
      total,
      withIcd,
      withTreatment,
      withoutIcd: total - withIcd,
      withoutTreatment: total - withTreatment
    };
  } catch (err) {
    logger.error(`Lỗi lấy thống kê diseases: ${err.message}`);
    throw err;
  }
};

/**
 * Tìm disease theo tên (fuzzy search)
 * @param {string} name - Tên bệnh
 * @param {number} limit - Giới hạn kết quả
 * @returns {Promise<Array>} Danh sách diseases tìm được
 */
const findDiseasesByName = async (name, limit = 10) => {
  try {
    // Đảm bảo limit là số nguyên an toàn
    const safeLimit = Math.max(1, Math.min(parseInt(limit) || 10, 100));
    
    // Sử dụng template string thay vì placeholder cho LIMIT
    const query = `SELECT * FROM diseases 
       WHERE name LIKE ? OR name LIKE ? OR name LIKE ?
       ORDER BY 
         CASE 
           WHEN name = ? THEN 1
           WHEN name LIKE ? THEN 2
           WHEN name LIKE ? THEN 3
           ELSE 4
         END,
         name ASC
       LIMIT ${safeLimit}`;
    
    const [rows] = await db.execute(
      query,
      [
        `%${name}%`,           // Chứa tên
        `${name}%`,            // Bắt đầu bằng tên
        `%${name}`,            // Kết thúc bằng tên
        name,                  // Chính xác
        `${name}%`,            // Bắt đầu bằng tên
        `%${name}`             // Kết thúc bằng tên
      ]
    );

    logger.info(`Tìm diseases theo tên thành công: ${rows.length} kết quả cho "${name}"`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi tìm diseases theo tên: ${err.message}`);
    throw err;
  }
};

/**
 * Kiểm tra disease đã tồn tại chưa
 * @param {string} name - Tên bệnh
 * @param {string} icdCode - Mã ICD (optional)
 * @returns {Promise<boolean>} True nếu đã tồn tại
 */
const isDiseaseExists = async (name, icdCode = null) => {
  try {
    let whereClause = 'name = ?';
    let queryParams = [name];

    if (icdCode) {
      whereClause += ' OR icd_code = ?';
      queryParams.push(icdCode);
    }

    const [rows] = await db.execute(
      `SELECT disease_id FROM diseases WHERE ${whereClause}`,
      queryParams
    );

    return rows.length > 0;
  } catch (err) {
    logger.error(`Lỗi kiểm tra disease tồn tại: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy diseases phổ biến (được dự đoán nhiều nhất)
 * @param {number} limit - Số lượng diseases
 * @returns {Promise<Array>} Danh sách diseases phổ biến
 */
const getPopularDiseases = async (limit = 10) => {
  try {
    const [rows] = await db.execute(`
      SELECT d.*, COUNT(p.pred_id) as prediction_count
      FROM diseases d
      LEFT JOIN predictions p ON d.disease_id = p.predicted_disease_id
      GROUP BY d.disease_id
      HAVING prediction_count > 0
      ORDER BY prediction_count DESC, d.name ASC
      LIMIT ?
    `, [limit]);

    logger.info(`Lấy diseases phổ biến thành công: ${rows.length} diseases`);
    return rows;
  } catch (err) {
    logger.error(`Lỗi lấy diseases phổ biến: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createDisease,
  getDiseaseById,
  getDiseaseByIcdCode,
  updateDisease,
  deleteDisease,
  getAllDiseases,
  searchDiseases,
  getAllDiseasesList,
  getDiseaseStats,
  findDiseasesByName,
  isDiseaseExists,
  getPopularDiseases
};