const winston = require('winston');

const { 
  getAllUsers, 
  getUserById, 
  updateUser: updateUserModel, 
  deleteUser: deleteUserModel,
  isUsernameExists,
  isEmailExists
} = require('../models/user');
const { 
  getAllPatients, 
  getPatientStats,
  searchPatients,
  deletePatient
} = require('../models/patient');
const { 
  getAllDoctors, 
  getDoctorStats,
  createDoctor: createDoctorModel,
  updateDoctor: updateDoctorModel,
  deleteDoctor: deleteDoctorModel
} = require('../models/doctor');
const { 
  getAllAppointments, 
  getAppointmentStats,
  updateAppointmentStatus
} = require('../models/appointment');
const { 
  getAllPredictions, 
  getPredictionStats
} = require('../models/prediction');
const { 
  getAllChatLogs, 
  getChatLogStats
} = require('../models/chatLog');
const { 
  getAllDiseases,
  createDisease: createDiseaseModel,
  updateDisease: updateDiseaseModel,
  deleteDisease: deleteDiseaseModel
} = require('../models/disease');
const { 
  exportUsersToCSV,
  exportPatientsToCSV,
  exportAppointmentsToCSV,
  exportPredictionsToCSV,
  exportReportToCSV,
  generateStatsReport
} = require('../utils/export');

// Tạo logger cho admin controller
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/admin.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Lấy dashboard thống kê tổng hợp
 */
const getDashboardStats = async (req, res) => {
  try {
    // Lấy thống kê từ các models
    const [
      userStats,
      patientStats,
      doctorStats,
      appointmentStats,
      predictionStats,
      chatStats
    ] = await Promise.all([
      getAllUsers(1, 1), // Chỉ lấy count
      getPatientStats(),
      getDoctorStats(),
      getAppointmentStats(),
      getPredictionStats(),
      getChatLogStats()
    ]);

    const dashboardData = {
      overview: {
        totalUsers: userStats.pagination.totalItems,
        totalPatients: patientStats.total,
        totalDoctors: doctorStats.total,
        totalAppointments: appointmentStats.total,
        totalPredictions: predictionStats.total,
        totalChats: chatStats.total
      },
      users: {
        byRole: userStats.users.reduce((acc, user) => {
          acc[user.role] = (acc[user.role] || 0) + 1;
          return acc;
        }, {})
      },
      patients: {
        byGender: patientStats.byGender,
        byAge: patientStats.byAge
      },
      doctors: {
        bySpecialization: doctorStats.bySpecialization
      },
      appointments: {
        byStatus: appointmentStats.byStatus,
        monthly: appointmentStats.monthly
      },
      predictions: {
        byDisease: predictionStats.byDisease,
        monthly: predictionStats.monthly
      },
      chats: {
        monthly: chatStats.monthly,
        topUsers: chatStats.topUsers
      }
    };

    res.json({
      success: true,
      data: {
        dashboard: dashboardData,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy dashboard stats: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Quản lý users
 */
const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    
    const result = await getAllUsers(parseInt(page), parseInt(limit), role);

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách users: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

const updateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;

    // Kiểm tra user có tồn tại không
    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy user'
      });
    }

    // Kiểm tra username/email trùng lặp nếu có thay đổi
    if (updateData.username && updateData.username !== user.username) {
      if (await isUsernameExists(updateData.username)) {
        return res.status(400).json({
          success: false,
          error: 'Tên đăng nhập đã tồn tại'
        });
      }
    }

    if (updateData.email && updateData.email !== user.email) {
      if (await isEmailExists(updateData.email)) {
        return res.status(400).json({
          success: false,
          error: 'Email đã được sử dụng'
        });
      }
    }

    const success = await updateUserModel(userId, updateData);
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Không thể cập nhật user'
      });
    }

    logger.info(`Admin ${req.user.id} đã cập nhật user ${userId}`);

    res.json({
      success: true,
      message: 'Cập nhật user thành công'
    });
  } catch (err) {
    logger.error(`Lỗi cập nhật user: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    // Không cho phép xóa chính mình
    if (parseInt(userId) === req.user.id) {
      return res.status(400).json({
        success: false,
        error: 'Không thể xóa tài khoản của chính mình'
      });
    }

    const success = await deleteUserModel(userId);
    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy user để xóa'
      });
    }

    logger.info(`Admin ${req.user.id} đã xóa user ${userId}`);

    res.json({
      success: true,
      message: 'Xóa user thành công'
    });
  } catch (err) {
    logger.error(`Lỗi xóa user: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Quản lý patients
 */
const getPatients = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    
    const result = await getAllPatients(parseInt(page), parseInt(limit), search);

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách patients: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Quản lý doctors
 */
const getDoctors = async (req, res) => {
  try {
    const { page = 1, limit = 10, specialization, search } = req.query;
    
    const result = await getAllDoctors(parseInt(page), parseInt(limit), specialization, search);

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách doctors: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

const createDoctor = async (req, res) => {
  try {
    const { name, specialization, contact } = req.body;

    if (!name || !specialization || !contact) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp đầy đủ thông tin bác sĩ'
      });
    }

    const doctorId = await createDoctorModel(name, specialization, contact);

    logger.info(`Admin ${req.user.id} đã tạo doctor ${doctorId}`);

    res.status(201).json({
      success: true,
      message: 'Tạo bác sĩ thành công',
      data: {
        doctorId,
        name,
        specialization,
        contact
      }
    });
  } catch (err) {
    logger.error(`Lỗi tạo doctor: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Quản lý appointments
 */
const getAppointments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    
    const result = await getAllAppointments(parseInt(page), parseInt(limit), status, search);

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách appointments: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Quản lý diseases
 */
const getDiseases = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    
    const result = await getAllDiseases(parseInt(page), parseInt(limit), search);

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách diseases: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

const createDisease = async (req, res) => {
  try {
    const { name, description, icdCode, treatment } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Tên bệnh là bắt buộc'
      });
    }

    const diseaseId = await createDiseaseModel(name, description, icdCode, treatment);

    logger.info(`Admin ${req.user.id} đã tạo disease ${diseaseId}`);

    res.status(201).json({
      success: true,
      message: 'Tạo bệnh thành công',
      data: {
        diseaseId,
        name,
        description,
        icdCode,
        treatment
      }
    });
  } catch (err) {
    logger.error(`Lỗi tạo disease: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Xuất báo cáo
 */
const exportReport = async (req, res) => {
  try {
    const { type, format = 'csv' } = req.query;

    if (!type) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng chọn loại báo cáo'
      });
    }

    let filePath;
    let filename;

    switch (type) {
      case 'users':
        const usersResult = await getAllUsers(1, 1000);
        filePath = await exportUsersToCSV(usersResult.users, 'users_report');
        filename = 'users_report.csv';
        break;
      
      case 'patients':
        const patientsResult = await getAllPatients(1, 1000);
        filePath = await exportPatientsToCSV(patientsResult.patients, 'patients_report');
        filename = 'patients_report.csv';
        break;
      
      case 'appointments':
        const appointmentsResult = await getAllAppointments(1, 1000);
        filePath = await exportAppointmentsToCSV(appointmentsResult.appointments, 'appointments_report');
        filename = 'appointments_report.csv';
        break;
      
      case 'predictions':
        const predictionsResult = await getAllPredictions(1, 1000);
        filePath = await exportPredictionsToCSV(predictionsResult.predictions, 'predictions_report');
        filename = 'predictions_report.csv';
        break;
      
      case 'summary':
        const stats = await generateStatsReport({
          totalUsers: (await getAllUsers(1, 1)).pagination.totalItems,
          totalPatients: (await getPatientStats()).total,
          totalDoctors: (await getDoctorStats()).total,
          totalAppointments: (await getAppointmentStats()).total,
          totalPredictions: (await getPredictionStats()).total,
          totalChats: (await getChatLogStats()).total
        });
        filePath = await exportReportToCSV(stats, 'summary_report');
        filename = 'summary_report.csv';
        break;
      
      default:
        return res.status(400).json({
          success: false,
          error: 'Loại báo cáo không hợp lệ'
        });
    }

    logger.info(`Admin ${req.user.id} đã xuất báo cáo ${type}`);

    res.json({
      success: true,
      message: 'Xuất báo cáo thành công',
      data: {
        filePath,
        filename,
        downloadUrl: `/api/admin/download/${filename}`
      }
    });
  } catch (err) {
    logger.error(`Lỗi xuất báo cáo: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy thống kê chi tiết
 */
const getDetailedStats = async (req, res) => {
  try {
    const { type } = req.params;

    let stats;
    switch (type) {
      case 'users':
        stats = await getAllUsers(1, 1000);
        break;
      case 'patients':
        stats = await getPatientStats();
        break;
      case 'doctors':
        stats = await getDoctorStats();
        break;
      case 'appointments':
        stats = await getAppointmentStats();
        break;
      case 'predictions':
        stats = await getPredictionStats();
        break;
      case 'chats':
        stats = await getChatLogStats();
        break;
      default:
        return res.status(400).json({
          success: false,
          error: 'Loại thống kê không hợp lệ'
        });
    }

    res.json({
      success: true,
      data: {
        type,
        statistics: stats,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy thống kê chi tiết: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  updateUser,
  deleteUser,
  getPatients,
  getDoctors,
  createDoctor,
  getAppointments,
  getDiseases,
  createDisease,
  exportReport,
  getDetailedStats
};