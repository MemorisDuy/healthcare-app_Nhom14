/**
 * USER ROUTES
 * Routes xử lý các chức năng liên quan đến user/patient

 */

const express = require('express');
const router = express.Router();

// Import database
const db = require('../config/database');

// Import models
const { 
  getPatientByUserId, 
  updatePatient, 
  // getPatientStats, // Reserved for future use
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
  // getAppointmentStats // Reserved for future use
} = require('../models/appointment');
const { 
  getPredictionsByPatient
  // getPredictionStats // Reserved for future use
} = require('../models/prediction');
const { 
  getChatLogsByUser
  // getChatLogStats // Reserved for future use
} = require('../models/chatLog');
const Follower = require('../models/follower');

// Import middleware
const { 
  authMiddleware, 
  // patientMiddleware, // Reserved for future use
  adminMiddleware,
  resourceAccessMiddleware 
} = require('../middleware/auth');
// const { validate } = require('../utils/validation'); // Reserved for future use

// Import utilities
const { sendEmail } = require('../utils/email');
const winston = require('winston');

// Logger cho user routes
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

// Tất cả routes cần authentication
router.use(authMiddleware);

/**
 * Lấy thông tin profile của user hiện tại
 * GET /api/user/profile
 */
router.get('/profile', async (req, res) => {
  try {
    logger.info(`User ${req.user.id} yêu cầu thông tin profile`);
    
    // Lấy thông tin user từ database
    const user = await getUserById(req.user.id);
    if (!user) {
      logger.warn(`Không tìm thấy user với ID: ${req.user.id}`);
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy thông tin user'
      });
    }

    // Lấy thông tin patient nếu có
    let patient = null;
    if (user.role === 'patient') {
      patient = await getPatientByUserId(req.user.id);
    }

    // Chuẩn bị response data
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

    // Thêm thông tin patient nếu có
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
});

/**
 * Cập nhật thông tin profile
 * PUT /api/user/profile
 */
router.put('/profile', async (req, res) => {
  try {
    const { name, age, gender, address, email } = req.body;
    logger.info(`User ${req.user.id} cập nhật profile`);

    // Validate input
    if (!name || !age || !gender) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp đầy đủ thông tin bắt buộc'
      });
    }

    // Cập nhật thông tin user nếu có email
    if (email) {
      const userUpdateSuccess = await updateUser(req.user.id, { email });
      if (!userUpdateSuccess) {
        logger.warn(`Không thể cập nhật email cho user ${req.user.id}`);
      }
    }

    // Cập nhật thông tin patient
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
});

/**
 * Đổi mật khẩu
 * PUT /api/user/change-password
 */
router.put('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    logger.info(`User ${req.user.id} yêu cầu đổi mật khẩu`);

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Mật khẩu mới phải có ít nhất 6 ký tự'
      });
    }

    // Cập nhật mật khẩu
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
        `
          <h3>Mật khẩu đã được thay đổi</h3>
          <p>Xin chào ${user.username},</p>
          <p>Mật khẩu tài khoản của bạn đã được thay đổi thành công.</p>
          <p>Nếu bạn không thực hiện thay đổi này, vui lòng liên hệ với chúng tôi ngay lập tức.</p>
          <p>Trân trọng,<br>Đội ngũ Healthcare App</p>
        `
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
});

/**
 * Lấy thống kê cá nhân
 * GET /api/user/stats
 */
router.get('/stats', async (req, res) => {
  try {
    logger.info(`User ${req.user.id} yêu cầu thống kê cá nhân`);
    
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    // Lấy thống kê từ các bảng khác
    const [appointmentsResult, predictionsResult, chatLogsResult] = await Promise.all([
      getAppointmentsByPatient(patient.patient_id, 1, 1), // Chỉ lấy tổng số
      getPredictionsByPatient(patient.patient_id, 1, 1), // Chỉ lấy tổng số
      getChatLogsByUser(req.user.id, 1, 1) // Chỉ lấy tổng số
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
});

/**
 * Lấy lịch sử hoạt động
 * GET /api/user/activity
 */
router.get('/activity', async (req, res) => { // FIX: Bỏ authMiddleware trùng lặp
  try {
    const { page = 1, limit = 10 } = req.query;
    logger.info(`User ${req.user.id} (${req.user.role}) yêu cầu lịch sử hoạt động`);

    const patient = await getPatientByUserId(req.user.id);
    
    // Nếu là doctor/admin (không có patient record), chỉ lấy chat logs
    if (!patient && (req.user.role === 'doctor' || req.user.role === 'admin')) {
      const chatLogs = await getChatLogsByUser(req.user.id, parseInt(page), parseInt(limit));
      const activities = [];
      
      // Chỉ thêm chat logs cho doctor/admin
      chatLogs.chatLogs.forEach(chat => {
        activities.push({
          type: 'chat',
          title: 'Chat với AI',
          description: `Câu hỏi: ${chat.query.substring(0, 50)}...`,
          date: chat.date
        });
      });
      
      activities.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      return res.json({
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
    }
    
    // Nếu không phải doctor/admin mà không có patient record → lỗi
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    // Lấy các hoạt động gần đây cho bệnh nhân
    const [appointments, predictions, chatLogs] = await Promise.all([
      getAppointmentsByPatient(patient.patient_id, parseInt(page), parseInt(limit)),
      getPredictionsByPatient(patient.patient_id, parseInt(page), parseInt(limit)),
      getChatLogsByUser(req.user.id, parseInt(page), parseInt(limit))
    ]);

    // Kết hợp và sắp xếp theo thời gian
    const activities = [];

    // Thêm appointments
    appointments.appointments.forEach(apt => {
      activities.push({
        type: 'appointment',
        title: `Lịch hẹn với bác sĩ ${apt.doctor_name}`,
        description: `Chuyên khoa: ${apt.specialization}`,
        date: apt.date_time,
        status: apt.status
      });
    });

    // Thêm predictions
    predictions.predictions.forEach(pred => {
      activities.push({
        type: 'prediction',
        title: 'Dự đoán bệnh',
        description: `Triệu chứng: ${pred.symptoms.substring(0, 50)}...`,
        date: pred.date,
        predictedDisease: pred.predicted_disease_name
      });
    });

    // Thêm chat logs
    chatLogs.chatLogs.forEach(chat => {
      activities.push({
        type: 'chat',
        title: 'Chat với AI',
        description: `Câu hỏi: ${chat.query.substring(0, 50)}...`,
        date: chat.date
      });
    });

    // Sắp xếp theo thời gian (mới nhất trước)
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
});

/**
 * Tìm kiếm bệnh nhân (chỉ admin)
 * GET /api/user/search
 */
router.get('/search', adminMiddleware, async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;
    logger.info(`Admin ${req.user.id} tìm kiếm bệnh nhân: "${q}"`);

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Từ khóa tìm kiếm phải có ít nhất 2 ký tự'
      });
    }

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
});

/**
 * Xóa tài khoản (chỉ admin hoặc chính user đó)
 * DELETE /api/user/:userId
 */
router.delete('/:userId', resourceAccessMiddleware('user'), async (req, res) => {
  try {
    const { userId } = req.params;
    logger.info(`User ${req.user.id} yêu cầu xóa tài khoản ${userId}`);

    // Kiểm tra quyền
    if (req.user.role !== 'admin' && parseInt(userId) !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền xóa tài khoản này'
      });
    }

    // Không cho phép admin xóa chính mình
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
});

// Get user profile by ID - for community profile cards
router.get('/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const user = await getUserById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Import Follower model to get follow info    
    // Get follower/following counts
    let followersCount = 0;
    let followingCount = 0;
    let isFollowing = false;
    
    try {
      // Count followers (người theo dõi user này)
      const followersData = await db.execute(
        'SELECT COUNT(*) as count FROM user_followers WHERE following_id = ?',
        [userId]
      );
      followersCount = followersData[0][0]?.count || 0;
      
      // Count following (người mà user này theo dõi)
      const followingData = await db.execute(
        'SELECT COUNT(*) as count FROM user_followers WHERE follower_id = ?',
        [userId]
      );
      followingCount = followingData[0][0]?.count || 0;
      
      // Check if current user is following this user
      isFollowing = await Follower.isFollowing(currentUserId, userId);
    } catch (followerErr) {
      logger.warn(`Could not get follower info: ${followerErr.message}`);
    }

    // Get patient info if user is a patient
    let patientInfo = null;
    if (user.role === 'patient') {
      try {
        patientInfo = await getPatientByUserId(userId);
      } catch (err) {
        logger.warn(`Could not get patient info: ${err.message}`);
      }
    }

    // Return public user information
    res.json({
      success: true,
      data: {
        user_id: user.user_id,
        username: user.username,
        email: user.email,
        role: user.role,
        is_verified: user.is_verified,
        created_at: user.created_at,
        followers_count: followersCount,
        following_count: followingCount,
        is_following: isFollowing,
        patient: patientInfo ? {
          patient_id: patientInfo.patient_id,
          name: patientInfo.name,
          age: patientInfo.age,
          gender: patientInfo.gender,
          address: patientInfo.address
        } : null
      }
    });
  } catch (err) {
    logger.error(`Error getting user profile: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Error retrieving user profile'
    });
  }
});

module.exports = router;
