const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const fs = require('fs');
const path = require('path');
const winston = require('winston');

// Tạo logger cho export
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/export.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tạo thư mục exports nếu chưa có
 */
const ensureExportDir = () => {
  const exportDir = path.join(__dirname, '../exports');
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }
  return exportDir;
};

/**
 * Xuất danh sách users ra file CSV
 * @param {Array} users - Danh sách users
 * @param {string} filename - Tên file (không cần extension)
 * @returns {Promise<string>} Đường dẫn file đã tạo
 */
const exportUsersToCSV = async (users, filename = 'users') => {
  try {
    const exportDir = ensureExportDir();
    const filePath = path.join(exportDir, `${filename}_${Date.now()}.csv`);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'user_id', title: 'ID' },
        { id: 'username', title: 'Tên đăng nhập' },
        { id: 'email', title: 'Email' },
        { id: 'role', title: 'Vai trò' },
        { id: 'created_at', title: 'Ngày tạo' }
      ],
      encoding: 'utf8'
    });

    // Chuyển đổi dữ liệu
    const csvData = users.map(user => ({
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      role: user.role,
      created_at: new Date(user.created_at).toLocaleString('vi-VN')
    }));

    await csvWriter.writeRecords(csvData);
    
    logger.info(`Xuất ${users.length} users thành công: ${filePath}`);
    return filePath;
  } catch (error) {
    logger.error(`Lỗi xuất users CSV: ${error.message}`);
    throw error;
  }
};

/**
 * Xuất danh sách patients ra file CSV
 * @param {Array} patients - Danh sách patients
 * @param {string} filename - Tên file (không cần extension)
 * @returns {Promise<string>} Đường dẫn file đã tạo
 */
const exportPatientsToCSV = async (patients, filename = 'patients') => {
  try {
    const exportDir = ensureExportDir();
    const filePath = path.join(exportDir, `${filename}_${Date.now()}.csv`);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'patient_id', title: 'ID Bệnh nhân' },
        { id: 'name', title: 'Tên' },
        { id: 'age', title: 'Tuổi' },
        { id: 'gender', title: 'Giới tính' },
        { id: 'address', title: 'Địa chỉ' },
        { id: 'username', title: 'Tên đăng nhập' },
        { id: 'email', title: 'Email' }
      ],
      encoding: 'utf8'
    });

    // Chuyển đổi dữ liệu
    const csvData = patients.map(patient => ({
      patient_id: patient.patient_id,
      name: patient.name,
      age: patient.age,
      gender: patient.gender === 'male' ? 'Nam' : patient.gender === 'female' ? 'Nữ' : 'Khác',
      address: patient.address || '',
      username: patient.username || '',
      email: patient.email || ''
    }));

    await csvWriter.writeRecords(csvData);
    
    logger.info(`Xuất ${patients.length} patients thành công: ${filePath}`);
    return filePath;
  } catch (error) {
    logger.error(`Lỗi xuất patients CSV: ${error.message}`);
    throw error;
  }
};

/**
 * Xuất danh sách appointments ra file CSV
 * @param {Array} appointments - Danh sách appointments
 * @param {string} filename - Tên file (không cần extension)
 * @returns {Promise<string>} Đường dẫn file đã tạo
 */
const exportAppointmentsToCSV = async (appointments, filename = 'appointments') => {
  try {
    const exportDir = ensureExportDir();
    const filePath = path.join(exportDir, `${filename}_${Date.now()}.csv`);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'appointment_id', title: 'ID Lịch hẹn' },
        { id: 'patient_name', title: 'Tên bệnh nhân' },
        { id: 'doctor_name', title: 'Tên bác sĩ' },
        { id: 'specialization', title: 'Chuyên khoa' },
        { id: 'date_time', title: 'Ngày giờ' },
        { id: 'status', title: 'Trạng thái' }
      ],
      encoding: 'utf8'
    });

    // Chuyển đổi dữ liệu
    const csvData = appointments.map(appointment => ({
      appointment_id: appointment.appointment_id,
      patient_name: appointment.patient_name || '',
      doctor_name: appointment.doctor_name || '',
      specialization: appointment.specialization || '',
      date_time: new Date(appointment.date_time).toLocaleString('vi-VN'),
      status: appointment.status === 'pending' ? 'Chờ xác nhận' : 
              appointment.status === 'confirmed' ? 'Đã xác nhận' : 'Đã hủy'
    }));

    await csvWriter.writeRecords(csvData);
    
    logger.info(`Xuất ${appointments.length} appointments thành công: ${filePath}`);
    return filePath;
  } catch (error) {
    logger.error(`Lỗi xuất appointments CSV: ${error.message}`);
    throw error;
  }
};

/**
 * Xuất danh sách predictions ra file CSV
 * @param {Array} predictions - Danh sách predictions
 * @param {string} filename - Tên file (không cần extension)
 * @returns {Promise<string>} Đường dẫn file đã tạo
 */
const exportPredictionsToCSV = async (predictions, filename = 'predictions') => {
  try {
    const exportDir = ensureExportDir();
    const filePath = path.join(exportDir, `${filename}_${Date.now()}.csv`);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'pred_id', title: 'ID Dự đoán' },
        { id: 'patient_name', title: 'Tên bệnh nhân' },
        { id: 'symptoms', title: 'Triệu chứng' },
        { id: 'predicted_disease', title: 'Bệnh dự đoán' },
        { id: 'date', title: 'Ngày dự đoán' }
      ],
      encoding: 'utf8'
    });

    // Chuyển đổi dữ liệu
    const csvData = predictions.map(prediction => ({
      pred_id: prediction.pred_id,
      patient_name: prediction.patient_name || '',
      symptoms: prediction.symptoms,
      predicted_disease: prediction.predicted_disease || '',
      date: new Date(prediction.date).toLocaleString('vi-VN')
    }));

    await csvWriter.writeRecords(csvData);
    
    logger.info(`Xuất ${predictions.length} predictions thành công: ${filePath}`);
    return filePath;
  } catch (error) {
    logger.error(`Lỗi xuất predictions CSV: ${error.message}`);
    throw error;
  }
};

/**
 * Xuất báo cáo tổng hợp ra file CSV
 * @param {Object} reportData - Dữ liệu báo cáo
 * @param {string} filename - Tên file (không cần extension)
 * @returns {Promise<string>} Đường dẫn file đã tạo
 */
const exportReportToCSV = async (reportData, filename = 'report') => {
  try {
    const exportDir = ensureExportDir();
    const filePath = path.join(exportDir, `${filename}_${Date.now()}.csv`);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'metric', title: 'Chỉ số' },
        { id: 'value', title: 'Giá trị' },
        { id: 'description', title: 'Mô tả' }
      ],
      encoding: 'utf8'
    });

    // Chuyển đổi dữ liệu báo cáo
    const csvData = [
      { metric: 'Tổng số người dùng', value: reportData.totalUsers || 0, description: 'Tổng số tài khoản đã đăng ký' },
      { metric: 'Tổng số bệnh nhân', value: reportData.totalPatients || 0, description: 'Tổng số bệnh nhân trong hệ thống' },
      { metric: 'Tổng số bác sĩ', value: reportData.totalDoctors || 0, description: 'Tổng số bác sĩ trong hệ thống' },
      { metric: 'Tổng số lịch hẹn', value: reportData.totalAppointments || 0, description: 'Tổng số lịch hẹn đã tạo' },
      { metric: 'Lịch hẹn đã xác nhận', value: reportData.confirmedAppointments || 0, description: 'Số lịch hẹn đã được xác nhận' },
      { metric: 'Tổng số dự đoán', value: reportData.totalPredictions || 0, description: 'Tổng số lần dự đoán bệnh' },
      { metric: 'Tổng số chat', value: reportData.totalChats || 0, description: 'Tổng số cuộc trò chuyện với chatbot' }
    ];

    await csvWriter.writeRecords(csvData);
    
    logger.info(`Xuất báo cáo tổng hợp thành công: ${filePath}`);
    return filePath;
  } catch (error) {
    logger.error(`Lỗi xuất báo cáo CSV: ${error.message}`);
    throw error;
  }
};

/**
 * Tạo báo cáo thống kê tổng hợp
 * @param {Object} stats - Dữ liệu thống kê
 * @returns {Object} Báo cáo đã format
 */
const generateStatsReport = (stats) => {
  const report = {
    summary: {
      totalUsers: stats.totalUsers || 0,
      totalPatients: stats.totalPatients || 0,
      totalDoctors: stats.totalDoctors || 0,
      totalAppointments: stats.totalAppointments || 0,
      totalPredictions: stats.totalPredictions || 0,
      totalChats: stats.totalChats || 0
    },
    appointments: {
      pending: stats.pendingAppointments || 0,
      confirmed: stats.confirmedAppointments || 0,
      cancelled: stats.cancelledAppointments || 0
    },
    users: {
      patients: stats.patientUsers || 0,
      doctors: stats.doctorUsers || 0,
      admins: stats.adminUsers || 0
    },
    generatedAt: new Date().toLocaleString('vi-VN')
  };

  return report;
};

/**
 * Xóa file export cũ (giữ lại 10 file gần nhất)
 * @param {string} pattern - Pattern để tìm file (ví dụ: 'users_')
 */
const cleanupOldExports = (pattern = '') => {
  try {
    const exportDir = ensureExportDir();
    const files = fs.readdirSync(exportDir)
      .filter(file => file.endsWith('.csv') && (pattern === '' || file.startsWith(pattern)))
      .map(file => ({
        name: file,
        path: path.join(exportDir, file),
        stats: fs.statSync(path.join(exportDir, file))
      }))
      .sort((a, b) => b.stats.mtime - a.stats.mtime);

    // Xóa file cũ hơn 10 file gần nhất
    if (files.length > 10) {
      const filesToDelete = files.slice(10);
      filesToDelete.forEach(file => {
        fs.unlinkSync(file.path);
        logger.info(`Đã xóa file export cũ: ${file.name}`);
      });
    }
  } catch (error) {
    logger.error(`Lỗi cleanup exports: ${error.message}`);
  }
};

module.exports = {
  exportUsersToCSV,
  exportPatientsToCSV,
  exportAppointmentsToCSV,
  exportPredictionsToCSV,
  exportReportToCSV,
  generateStatsReport,
  cleanupOldExports,
  ensureExportDir
};


