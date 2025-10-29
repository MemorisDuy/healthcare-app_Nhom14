const winston = require('winston');
const { 
  getPatientByUserId, 
  updatePatient, 
  searchPatients,
  createPatient 
} = require('../models/patient');
const { 
  getUserById, 
  updateUser, 
  updateUserPassword,
  deleteUser 
} = require('../models/user');
const { 
  getAppointmentsByPatient 
} = require('../models/appointment');
const { 
  getPredictionsByPatient 
} = require('../models/prediction');
const { 
  getChatLogsByUser 
} = require('../models/chatLog');
const { sendEmail } = require('../utils/email');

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

 // Lấy thông tin profile của user hiện tại
 
const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id; 
    logger.info(`User ${userId} yêu cầu thông tin profile`);
    
    const user = await getUserById(userId);
    if (!user) {
      logger.warn(`Không tìm thấy user với ID: ${userId}`);
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy thông tin user'
      });
    }

    let patient = null;
    if (user.role === 'patient') { 
      patient = await getPatientByUserId(userId);
    }

    const responseData = {
      user: {
        id: user.user_id,
        username: user.username,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at
      }
    };

    if (patient) {
      responseData.patient = {
        id: patient.patient_id,
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        address: patient.address
      };
    }

    logger.info(`Lấy thông tin profile thành công cho user ${userId}`);
    res.json({
      success: true,
      data: responseData
    });
    
  } catch (err) {
    next(err); 
  }
};

// Cập nhật (hoặc TẠO MỚI) thông tin profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, age, gender, address, email } = req.body;
    const userId = req.user.id;
    logger.info(`User ${userId} cập nhật profile`);

    if (email) {
      const userUpdateSuccess = await updateUser(userId, { email });
      if (!userUpdateSuccess) {
        logger.warn(`Không thể cập nhật email cho user ${userId}`);
      }
    }
    
    const patient = await getPatientByUserId(userId);
    
    // Dữ liệu patient từ request
    const patientData = {
        name,
        age: parseInt(age),
        gender,
        address: address || ''
    };

    if (patient) {
      // ĐÃ CÓ HỒ SƠ -> CẬP NHẬT
      const patientUpdateSuccess = await updatePatient(patient.patient_id, patientData);

      if (!patientUpdateSuccess) {
        logger.warn(`Không thể cập nhật thông tin patient cho user ${userId}`);
        throw new Error('Không thể cập nhật thông tin bệnh nhân');
      }
    } else {
      // CHƯA CÓ HỒ SƠ -> TẠO MỚI
      logger.info(`Tạo hồ sơ patient mới cho user ${userId}`);
      const newPatientId = await createPatient(userId, patientData);
      
      if (!newPatientId) {
        logger.warn(`Không thể tạo hồ sơ patient cho user ${userId}`);
        throw new Error('Không thể tạo hồ sơ bệnh nhân');
      }
    }

    logger.info(`Cập nhật/Tạo profile thành công cho user ${userId}`);
    res.json({
      success: true,
      message: 'Cập nhật thông tin thành công'
    });
    
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body; 
    const userId = req.user.id;
    logger.info(`User ${userId} yêu cầu đổi mật khẩu`);
    
    const success = await updateUserPassword(userId, currentPassword, newPassword);    

    if (!success) {
      return res.status(400).json({
          success: false,
          error: 'Mật khẩu hiện tại không đúng hoặc không thể cập nhật'
      });
    }

    // Gửi email thông báo
    try {
      const user = await getUserById(userId);
      await sendEmail(
        user.email,
        'Thay đổi mật khẩu thành công',
        `<h3>Mật khẩu đã được thay đổi</h3>
         <p>Xin chào ${user.username},</p>
         <p>Mật khẩu tài khoản của bạn đã được thay đổi thành công.</p>
         <p>Nếu bạn không thực hiện thay đổi này, vui lòng liên hệ với chúng tôi ngay lập tức.</p>`
      );
    } catch (emailErr) {
      logger.warn(`Không thể gửi email thông báo đổi mật khẩu: ${emailErr.message}`);
    }

    logger.info(`Đổi mật khẩu thành công cho user ${userId}`);
    res.json({
      success: true,
      message: 'Đổi mật khẩu thành công'
    });
    
  } catch (err) {
    next(err);
  }
};

// Lấy thống kê cá nhân
 
const getUserStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    logger.info(`User ${userId} yêu cầu thống kê cá nhân`);
    
    const patient = await getPatientByUserId(userId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    const [appointmentsResult, predictionsResult, chatLogsResult] = await Promise.all([
      getAppointmentsByPatient(patient.patient_id, 1, 1),
      getPredictionsByPatient(patient.patient_id, 1, 1),
      getChatLogsByUser(userId, 1, 1) 
    ]);

    const stats = {
      totalAppointments: appointmentsResult.pagination.totalItems,
      totalPredictions: predictionsResult.pagination.totalItems,
      totalChats: chatLogsResult.pagination.totalItems,
      lastAppointment: appointmentsResult.appointments[0] || null,
      lastPrediction: predictionsResult.predictions[0] || null,
      lastChat: chatLogsResult.chatLogs[0] || null
    };

    logger.info(`Lấy thống kê thành công cho user ${userId}`);
    res.json({
      success: true,
      data: { stats }
    });
    
  } catch (err) {
    next(err);
  }
};

// Lấy lịch sử hoạt động
const getActivityHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    logger.info(`User ${userId} yêu cầu lịch sử hoạt động`);

    const patient = await getPatientByUserId(userId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    const [appointments, predictions, chatLogs] = await Promise.all([
      getAppointmentsByPatient(patient.patient_id, parseInt(page), parseInt(limit)),
      getPredictionsByPatient(patient.patient_id, parseInt(page), parseInt(limit)),
      getChatLogsByUser(userId, parseInt(page), parseInt(limit))
    ]);

    const activities = [];

    appointments.appointments.forEach(apt => {
      activities.push({
        type: 'appointment',
        title: `Lịch hẹn với bác sĩ ${apt.doctor_name}`,
        description: `Chuyên khoa: ${apt.specialization}`,
        date: apt.date_time,
        status: apt.status
      });
    });

    predictions.predictions.forEach(pred => {
      activities.push({
        type: 'prediction',
        title: 'Dự đoán bệnh',
        description: `Triệu chứng: ${pred.symptoms.substring(0, 50)}...`,
        date: pred.date,
        predictedDisease: pred.predicted_disease_name
      });
    });

    chatLogs.chatLogs.forEach(chat => {
      activities.push({
        type: 'chat',
        title: 'Chat với AI',
        description: `Câu hỏi: ${chat.query.substring(0, 50)}...`,
        date: chat.date
      });
    });

    activities.sort((a, b) => new Date(b.date) - new Date(a.date));

    logger.info(`Lấy lịch sử hoạt động thành công cho user ${userId}`);
    res.json({
      success: true,
      data: {
        activities: activities.slice(0, parseInt(limit)),
        pagination: {
          currentPage: parseInt(page),
          totalItems: activities.length,
          itemsPerPage: parseInt(limit)
        }
      }
    });
    
  } catch (err) {
    next(err);
  }
};

// Tìm kiếm bệnh nhân (chỉ admin)

const searchUserPatients = async (req, res, next) => {
  try {
    const { q, limit = 10 } = req.query;
    logger.info(`Admin ${req.user.id} tìm kiếm bệnh nhân: "${q}"`);

    const results = await searchPatients(q.trim(), parseInt(limit));
    
    logger.info(`Tìm kiếm thành công: ${results.length} kết quả`);
    res.json({
      success: true,
      data: {
        patients: results,
        total: results.length
      }
    });
    
  } catch (err) {
    next(err);
  }
};

// Xóa tài khoản 

const deleteAccount = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const adminUserId = req.user.id;
    logger.info(`User ${adminUserId} yêu cầu xóa tài khoản ${userId}`);

    if (req.user.role !== 'admin' && parseInt(userId) !== adminUserId) {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền xóa tài khoản này'
      });
    }

    if (req.user.role === 'admin' && parseInt(userId) === adminUserId) {
      return res.status(400).json({
        success: false,
        error: 'Không thể xóa tài khoản admin hiện tại'
      });
    }

    const success = await deleteUser(parseInt(userId));
    
    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy tài khoản để xóa'
      });
    }

    logger.info(`Xóa tài khoản thành công: ${userId}`);
    res.json({
      success: true,
      message: 'Xóa tài khoản thành công'
    });
    
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getUserStats,
  getActivityHistory,
  searchUserPatients,
  deleteAccount
};
