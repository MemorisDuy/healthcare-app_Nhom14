const winston = require('winston');
const { 
  getPatientByUserId, 
  updatePatient, 
  searchPatients 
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

// Logger cho user controller (giống như trong file router cũ)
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

/**
 * Lấy thông tin profile của user hiện tại
 */
const getProfile = async (req, res) => {
  try {
    logger.info(`User ${req.user.id} yêu cầu thông tin profile`);
    
    const user = await getUserById(req.user.id);
    if (!user) {
      logger.warn(`Không tìm thấy user với ID: ${req.user.id}`);
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy thông tin user'
      });
    }

    let patient = null;
    if (user.role === 'patient') {
      patient = await getPatientByUserId(req.user.id);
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

    logger.info(`Lấy thông tin profile thành công cho user ${req.user.id}`);
    res.json({
      success: true,
      data: responseData
    });
    
  } catch (err) {
    logger.error(`Lỗi lấy profile cho user ${req.user.id}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy thông tin profile'
    });
  }
};

/**
 * Cập nhật thông tin profile
 */
const updateProfile = async (req, res) => {
  try {
    const { name, age, gender, address, email } = req.body;
    logger.info(`User ${req.user.id} cập nhật profile`);

    if (email) {
      const userUpdateSuccess = await updateUser(req.user.id, { email });
      if (!userUpdateSuccess) {
        logger.warn(`Không thể cập nhật email cho user ${req.user.id}`);
      }
    }

    const patient = await getPatientByUserId(req.user.id);
    if (patient) {
      const patientUpdateSuccess = await updatePatient(patient.patient_id, {
        name,
        age: parseInt(age),
        gender,
        address: address || ''
      });

      if (!patientUpdateSuccess) {
        logger.warn(`Không thể cập nhật thông tin patient cho user ${req.user.id}`);
        return res.status(500).json({
          success: false,
          error: 'Không thể cập nhật thông tin bệnh nhân'
        });
      }
    }

    logger.info(`Cập nhật profile thành công cho user ${req.user.id}`);
    res.json({
      success: true,
      message: 'Cập nhật thông tin thành công'
    });
    
  } catch (err) {
    logger.error(`Lỗi cập nhật profile cho user ${req.user.id}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi cập nhật thông tin'
    });
  }
};

/**
 * Đổi mật khẩu
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    logger.info(`User ${req.user.id} yêu cầu đổi mật khẩu`);
    
    const success = await updateUserPassword(req.user.id, newPassword);
    
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Không thể cập nhật mật khẩu'
      });
    }

    // Gửi email thông báo
    try {
      const user = await getUserById(req.user.id);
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

    logger.info(`Đổi mật khẩu thành công cho user ${req.user.id}`);
    res.json({
      success: true,
      message: 'Đổi mật khẩu thành công'
    });
    
  } catch (err) {
    logger.error(`Lỗi đổi mật khẩu cho user ${req.user.id}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi đổi mật khẩu'
    });
  }
};

/**
 * Lấy thống kê cá nhân
 */
const getUserStats = async (req, res) => {
  try {
    logger.info(`User ${req.user.id} yêu cầu thống kê cá nhân`);
    
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    const [appointmentsResult, predictionsResult, chatLogsResult] = await Promise.all([
      getAppointmentsByPatient(patient.patient_id, 1, 1),
      getPredictionsByPatient(patient.patient_id, 1, 1),
      getChatLogsByUser(req.user.id, 1, 1)
    ]);

    const stats = {
      totalAppointments: appointmentsResult.pagination.totalItems,
      totalPredictions: predictionsResult.pagination.totalItems,
      totalChats: chatLogsResult.pagination.totalItems,
      lastAppointment: appointmentsResult.appointments[0] || null,
      lastPrediction: predictionsResult.predictions[0] || null,
      lastChat: chatLogsResult.chatLogs[0] || null
    };

    logger.info(`Lấy thống kê thành công cho user ${req.user.id}`);
    res.json({
      success: true,
      data: { stats }
    });
    
  } catch (err) {
    logger.error(`Lỗi lấy thống kê cho user ${req.user.id}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy thống kê'
    });
  }
};

/**
 * Lấy lịch sử hoạt động
 */
const getActivityHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    logger.info(`User ${req.user.id} yêu cầu lịch sử hoạt động`);

    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    const [appointments, predictions, chatLogs] = await Promise.all([
      getAppointmentsByPatient(patient.patient_id, parseInt(page), parseInt(limit)),
      getPredictionsByPatient(patient.patient_id, parseInt(page), parseInt(limit)),
      getChatLogsByUser(req.user.id, parseInt(page), parseInt(limit))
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

    logger.info(`Lấy lịch sử hoạt động thành công cho user ${req.user.id}`);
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
    logger.error(`Lỗi lấy lịch sử hoạt động cho user ${req.user.id}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy lịch sử hoạt động'
    });
  }
};

/**
 * Tìm kiếm bệnh nhân (chỉ admin)
 */
const searchUserPatients = async (req, res) => {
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
    logger.error(`Lỗi tìm kiếm bệnh nhân: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi tìm kiếm'
    });
  }
};

/**
 * Xóa tài khoản 
 */
const deleteAccount = async (req, res) => {
  try {
    const { userId } = req.params;
    logger.info(`User ${req.user.id} yêu cầu xóa tài khoản ${userId}`);

    if (req.user.role !== 'admin' && parseInt(userId) !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền xóa tài khoản này'
      });
    }

    if (req.user.role === 'admin' && parseInt(userId) === req.user.id) {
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
    logger.error(`Lỗi xóa tài khoản ${req.params.userId}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi xóa tài khoản'
    });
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