/**
 * CALENDAR ROUTES
 * Routes xử lý các chức năng liên quan đến lịch hẹn
 */

const express = require('express');
const router = express.Router();

// Import controllers
const { 
  getPatientAppointments, 
  getAppointmentDetail, 
  cancelAppointment, 
  confirmAppointment,
  deleteAppointmentController,
  rescheduleAppointment,
  getAppointmentStats,
  getAvailableTimeSlots,
  getGoogleAuthUrl,
  handleGoogleCallback,
  syncWithGoogleCalendar,
  getAppointmentHistory,
  exportAppointments,
  getDoctorAppointments,
  updateAppointmentStatus
} = require('../controllers/calendarController');

// Import middleware
const { 
  authMiddleware, 
  doctorMiddleware, 
  adminMiddleware,  // eslint-disable-line no-unused-vars
  patientMiddleware  // eslint-disable-line no-unused-vars
} = require('../middleware/auth');
const { validate } = require('../utils/validation');  // eslint-disable-line no-unused-vars

// Import utilities
const winston = require('winston');

// Logger cho calendar routes
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/calendar.log' }),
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
 * Tạo lịch hẹn mới
 * POST /api/calendar
 * CHỈ DÀNH CHO BỆNH NHÂN - Bệnh nhân đặt lịch, bác sĩ sẽ duyệt
 */
router.post('/', async (req, res) => {
  try {
    // Kiểm tra quyền: Chỉ patient và admin mới được đặt lịch
    if (!['patient', 'admin'].includes(req.user.role)) {
      logger.warn(`User ${req.user.id} (${req.user.role}) cố gắng đặt lịch hẹn`);
      return res.status(403).json({
        success: false,
        error: 'Chỉ bệnh nhân mới có thể đặt lịch hẹn. Bác sĩ vui lòng sử dụng chức năng quản lý lịch hẹn.'
      });
    }

    logger.info(`User ${req.user.id} (${req.user.role}) tạo lịch hẹn mới`);
    logger.info(`Request body: ${JSON.stringify(req.body)}`);
    
    // Lấy patient_id từ user_id
    const db = require('../config/database');
    const [patients] = await db.execute(
      'SELECT patient_id FROM patients WHERE user_id = ?',
      [req.user.id]
    );
    
    if (patients.length === 0) {
      logger.warn(`User ${req.user.id} không có patient record`);
      return res.status(400).json({
        success: false,
        error: 'Bạn cần có hồ sơ bệnh nhân để đặt lịch hẹn'
      });
    }
    
    const patientId = patients[0].patient_id;
    const doctorId = req.body.doctor_id;
    const dateTime = new Date(`${req.body.date}T${req.body.time}`);
    const status = 'pending'; // Luôn là pending, chờ bác sĩ duyệt

    // Validate thời gian
    if (dateTime <= new Date()) {
      return res.status(400).json({
        success: false,
        error: 'Thời gian hẹn phải lớn hơn thời điểm hiện tại'
      });
    }

    // Gọi model function
    const { createAppointment: createAppointmentModel, hasAppointmentConflict } = require('../models/appointment');
    
    // Kiểm tra xung đột lịch hẹn
    const hasConflict = await hasAppointmentConflict(doctorId, dateTime);
    if (hasConflict) {
      return res.status(409).json({
        success: false,
        error: 'Bác sĩ đã có lịch hẹn trong khoảng thời gian này. Vui lòng chọn thời gian khác.'
      });
    }

    // Lấy patient_email, patient_phone và location từ request body
    const patientEmail = req.body.patient_email;
    const patientPhone = req.body.patient_phone;
    const location = req.body.location || '';

    const appointmentId = await createAppointmentModel(patientId, doctorId, dateTime, status, patientEmail, patientPhone, location);
    
    // Gửi email thông báo cho bác sĩ
    try {
      const { getDoctorById } = require('../models/doctor');
      const { getPatientByUserId } = require('../models/patient');
      const { sendNewAppointmentNotification } = require('../utils/email');
      
      const doctor = await getDoctorById(doctorId);
      const patient = await getPatientByUserId(req.user.id);
      
      if (doctor && patient) {
        await sendNewAppointmentNotification(doctor.contact, {
          doctorName: doctor.name,
          patientName: patient.name,
          patientEmail: patient.email,
          patientPhone: patient.phone,
          dateTime: dateTime.toLocaleString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          specialization: doctor.specialization
        });
        logger.info(`Email thông báo đã gửi đến bác sĩ ${doctor.name}`);
      }
    } catch (emailError) {
      logger.warn(`Không thể gửi email thông báo: ${emailError.message}`);
    }
    
    logger.info(`Tạo lịch hẹn thành công: ${appointmentId} - Chờ bác sĩ xác nhận`);
    res.status(201).json({
      success: true,
      message: 'Đặt lịch hẹn thành công! Bác sĩ sẽ xác nhận lịch hẹn của bạn sớm nhất. Bạn sẽ nhận được email thông báo khi bác sĩ duyệt.',
      data: {
        appointment_id: appointmentId,
        patient_id: patientId,
        doctor_id: doctorId,
        date_time: dateTime,
        status: 'pending',
        note: 'Lịch hẹn đang chờ bác sĩ xác nhận'
      }
    });
    
  } catch (error) {
    logger.error(`Lỗi tạo lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi tạo lịch hẹn'
    });
  }
});

/**
 * Lấy danh sách lịch hẹn của bệnh nhân
 * GET /api/calendar
 */
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    logger.info(`User ${req.user.id} lấy danh sách lịch hẹn`);
    
    const result = await getPatientAppointments(req.user.patient_id, {
      page: parseInt(page),
      limit: parseInt(limit),
      status
    });
    
    if (result.success) {
      logger.info(`Lấy danh sách lịch hẹn thành công: ${result.data.appointments.length} items`);
      res.json(result);
    } else {
      logger.warn(`Lấy danh sách lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi lấy danh sách lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy danh sách lịch hẹn'
    });
  }
});

/**
 * Lấy thống kê lịch hẹn
 * GET /api/calendar/stats
 */
router.get('/stats', async (req, res) => {
  try {
    logger.info(`User ${req.user.id} lấy thống kê lịch hẹn`);
    
    const result = await getAppointmentStats(req.user.patient_id);
    
    if (result.success) {
      logger.info(`Lấy thống kê lịch hẹn thành công`);
      res.json(result);
    } else {
      logger.warn(`Lấy thống kê lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi lấy thống kê lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy thống kê lịch hẹn'
    });
  }
});

/**
 * GET /api/calendar/doctors
 * Lấy danh sách bác sĩ
 * PHẢI ĐẶT TRƯỚC route /:appointmentId
 */
router.get('/doctors', authMiddleware, async (req, res) => {
  try {
    logger.info(`Lấy danh sách bác sĩ từ user ${req.user.id}`);
    
    const { getAllDoctors } = require('../models/doctor');
    const doctors = await getAllDoctors();
    
    logger.info(`Lấy danh sách bác sĩ thành công: ${doctors.length} bác sĩ`);
    res.json({
      success: true,
      data: doctors
    });
  } catch (error) {
    logger.error(`Lỗi lấy danh sách bác sĩ: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy danh sách bác sĩ'
    });
  }
});

/**
 * GET /api/appointments
 * Lấy danh sách appointments của user
 */
router.get('/appointments', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    
    logger.info(`User ${userId} (${userRole}) lấy danh sách appointments`);
    
    const { getAppointmentsByUserId } = require('../models/appointment');
    const appointments = await getAppointmentsByUserId(userId, userRole);
    
    logger.info(`Lấy danh sách appointments thành công: ${appointments.length} appointments`);
    res.json({
      success: true,
      data: appointments
    });
  } catch (error) {
    logger.error(`Lỗi lấy danh sách appointments: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy danh sách lịch hẹn'
    });
  }
});

/**
 * GET /api/appointments/stats
 * Lấy thống kê appointments của user
 */
router.get('/appointments/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    
    logger.info(`User ${userId} (${userRole}) lấy thống kê appointments`);
    
    const { getAppointmentStatsByUserId } = require('../models/appointment');
    const stats = await getAppointmentStatsByUserId(userId, userRole);
    
    logger.info(`Lấy thống kê appointments thành công`);
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error(`Lỗi lấy thống kê appointments: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy thống kê lịch hẹn'
    });
  }
});

/**
 * Lấy chi tiết lịch hẹn
 * GET /api/calendar/:appointmentId
 * PHẢI ĐẶT SAU tất cả các route cụ thể
 */
router.get('/:appointmentId', async (req, res) => {
  try {
    const { appointmentId } = req.params;
    logger.info(`User ${req.user.id} lấy chi tiết lịch hẹn ${appointmentId}`);
    
    const result = await getAppointmentDetail(appointmentId, req.user.id);
    
    if (result.success) {
      logger.info(`Lấy chi tiết lịch hẹn thành công: ${appointmentId}`);
      res.json(result);
    } else {
      logger.warn(`Lấy chi tiết lịch hẹn thất bại: ${result.error}`);
      res.status(404).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi lấy chi tiết lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy chi tiết lịch hẹn'
    });
  }
});

/**
 * Hủy lịch hẹn
 * PUT /api/calendar/:appointmentId/cancel
 * Bệnh nhân có thể hủy lịch hẹn của mình (khi còn pending)
 */
router.put('/:appointmentId/cancel', cancelAppointment);

/**
 * Xóa lịch hẹn vĩnh viễn
 * DELETE /api/calendar/:appointmentId
 * - Bệnh nhân: Chỉ xóa được lịch ĐÃ HỦY của mình
 * - Bác sĩ/Admin: Xóa được mọi lịch hẹn
 */
router.delete('/:appointmentId', authMiddleware, deleteAppointmentController);

/**
 * Đổi lịch hẹn
 * PUT /api/calendar/:appointmentId/reschedule
 */
router.put('/:appointmentId/reschedule', async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { date, time, duration } = req.body;
    logger.info(`User ${req.user.id} đổi lịch hẹn ${appointmentId}`);
    
    const newDateTime = new Date(`${date}T${time}`);
    const result = await rescheduleAppointment(appointmentId, newDateTime, duration, req.user.id);
    
    if (result.success) {
      logger.info(`Đổi lịch hẹn thành công: ${appointmentId}`);
      res.json(result);
    } else {
      logger.warn(`Đổi lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi đổi lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi đổi lịch hẹn'
    });
  }
});

/**
 * Lấy lịch sử lịch hẹn
 * GET /api/calendar/history
 */
router.get('/history', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    logger.info(`User ${req.user.id} lấy lịch sử lịch hẹn`);
    
    const result = await getAppointmentHistory(req.user.patient_id, {
      page: parseInt(page),
      limit: parseInt(limit)
    });
    
    if (result.success) {
      logger.info(`Lấy lịch sử lịch hẹn thành công: ${result.data.appointments.length} items`);
      res.json(result);
    } else {
      logger.warn(`Lấy lịch sử lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi lấy lịch sử lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy lịch sử lịch hẹn'
    });
  }
});

/**
 * Xuất lịch hẹn
 * GET /api/calendar/export
 */
router.get('/export', async (req, res) => {
  try {
    const { format = 'csv', startDate, endDate } = req.query;
    logger.info(`User ${req.user.id} xuất lịch hẹn`);
    
    const result = await exportAppointments(req.user.patient_id, {
      format,
      startDate,
      endDate
    });
    
    if (result.success) {
      logger.info(`Xuất lịch hẹn thành công`);
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.data);
    } else {
      logger.warn(`Xuất lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi xuất lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi xuất lịch hẹn'
    });
  }
});

/**
 * Lấy khung giờ trống
 * GET /api/calendar/available-slots
 */
router.get('/available-slots', async (req, res) => {
  try {
    const { doctorId, date } = req.query;
    logger.info(`User ${req.user.id} lấy khung giờ trống cho bác sĩ ${doctorId} ngày ${date}`);
    
    const result = await getAvailableTimeSlots(doctorId, date);
    
    if (result.success) {
      logger.info(`Lấy khung giờ trống thành công: ${result.data.slots.length} slots`);
      res.json(result);
    } else {
      logger.warn(`Lấy khung giờ trống thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi lấy khung giờ trống: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy khung giờ trống'
    });
  }
});

// Google Calendar integration routes
/**
 * Lấy URL xác thực Google Calendar
 * GET /api/calendar/google/auth-url
 */
router.get('/google/auth-url', async (req, res) => {
  try {
    logger.info(`User ${req.user.id} yêu cầu URL xác thực Google Calendar`);
    
    const result = await getGoogleAuthUrl(req.user.id);
    
    if (result.success) {
      logger.info(`Tạo URL xác thực Google Calendar thành công`);
      res.json(result);
    } else {
      logger.warn(`Tạo URL xác thực Google Calendar thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi tạo URL xác thực Google Calendar: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi tạo URL xác thực Google Calendar'
    });
  }
});

/**
 * Xử lý callback từ Google Calendar
 * GET /api/calendar/google/callback
 */
router.get('/google/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    logger.info(`User xử lý callback Google Calendar`);
    
    const result = await handleGoogleCallback(code, state);
    
    if (result.success) {
      logger.info(`Xử lý callback Google Calendar thành công`);
      res.redirect('/calendar?google_sync=success');
    } else {
      logger.warn(`Xử lý callback Google Calendar thất bại: ${result.error}`);
      res.redirect('/calendar?google_sync=error');
    }
  } catch (error) {
    logger.error(`Lỗi xử lý callback Google Calendar: ${error.message}`);
    res.redirect('/calendar?google_sync=error');
  }
});

/**
 * Đồng bộ với Google Calendar
 * POST /api/calendar/google/sync
 */
router.post('/google/sync', async (req, res) => {
  try {
    logger.info(`User ${req.user.id} đồng bộ với Google Calendar`);
    
    const result = await syncWithGoogleCalendar(req.user.id);
    
    if (result.success) {
      logger.info(`Đồng bộ Google Calendar thành công`);
      res.json(result);
    } else {
      logger.warn(`Đồng bộ Google Calendar thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi đồng bộ Google Calendar: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi đồng bộ Google Calendar'
    });
  }
});

// Doctor routes (cần quyền doctor)
/**
 * Lấy danh sách lịch hẹn của bác sĩ
 * GET /api/calendar/doctor/appointments
 */
router.get('/doctor/appointments', doctorMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, date } = req.query;
    logger.info(`Doctor ${req.user.id} lấy danh sách lịch hẹn`);
    
    const result = await getDoctorAppointments(req.user.doctor_id, {
      page: parseInt(page),
      limit: parseInt(limit),
      status,
      date
    });
    
    if (result.success) {
      logger.info(`Lấy danh sách lịch hẹn bác sĩ thành công: ${result.data.appointments.length} items`);
      res.json(result);
    } else {
      logger.warn(`Lấy danh sách lịch hẹn bác sĩ thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi lấy danh sách lịch hẹn bác sĩ: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy danh sách lịch hẹn bác sĩ'
    });
  }
});

/**
 * Xác nhận lịch hẹn
 * PUT /api/calendar/:appointmentId/confirm
 * CHỈ DÀNH CHO BÁC SĨ/ADMIN - Duyệt lịch hẹn mà bệnh nhân đã đặt
 */
router.put('/:appointmentId/confirm', doctorMiddleware, confirmAppointment);

/**
 * Cập nhật trạng thái lịch hẹn
 * PUT /api/calendar/:appointmentId/status
 */
router.put('/:appointmentId/status', doctorMiddleware, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status, notes } = req.body;
    logger.info(`Doctor ${req.user.id} cập nhật trạng thái lịch hẹn ${appointmentId}`);
    
    const result = await updateAppointmentStatus(appointmentId, status, notes, req.user.id);
    
    if (result.success) {
      logger.info(`Cập nhật trạng thái lịch hẹn thành công: ${appointmentId}`);
      res.json(result);
    } else {
      logger.warn(`Cập nhật trạng thái lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi cập nhật trạng thái lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi cập nhật trạng thái lịch hẹn'
    });
  }
});

// Admin routes (cần quyền admin)
// Route DELETE đã được định nghĩa ở trên với logic phân quyền trong controller

module.exports = router;
