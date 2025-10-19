/**
 * CALENDAR ROUTES
 * Routes xử lý các chức năng liên quan đến lịch hẹn
 * Tác giả: Nguyễn Ngọc Duy
 */

const express = require('express');
const router = express.Router();

// Import controllers
const { 
  createAppointment, 
  getPatientAppointments, 
  getAppointmentDetail, 
  cancelAppointment, 
  confirmAppointment,
  rescheduleAppointment,
  getAppointmentStats,
  getAvailableTimeSlots,
  getGoogleAuthUrl,
  handleGoogleCallback,
  syncWithGoogleCalendar,
  getAppointmentHistory,
  exportAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  deleteAppointment
} = require('../controllers/calendarController');

// Import middleware
const { 
  authMiddleware, 
  doctorMiddleware, 
  adminMiddleware,
  patientMiddleware 
} = require('../middleware/auth');
const { validate } = require('../utils/validation');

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
 */
router.post('/', async (req, res) => {
  try {
    logger.info(`User ${req.user.id} tạo lịch hẹn mới`);
    
    const appointmentData = {
      patient_id: req.user.patient_id,
      doctor_id: req.body.doctor_id,
      date_time: new Date(`${req.body.date}T${req.body.time}`),
      duration: req.body.duration || 60,
      notes: req.body.notes || '',
      email_reminder: req.body.email_reminder || false
    };

    const result = await createAppointment(appointmentData);
    
    if (result.success) {
      logger.info(`Tạo lịch hẹn thành công: ${result.data.appointment_id}`);
      res.status(201).json(result);
    } else {
      logger.warn(`Tạo lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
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
 * Lấy chi tiết lịch hẹn
 * GET /api/calendar/:appointmentId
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
 */
router.put('/:appointmentId/cancel', async (req, res) => {
  try {
    const { appointmentId } = req.params;
    logger.info(`User ${req.user.id} hủy lịch hẹn ${appointmentId}`);
    
    const result = await cancelAppointment(appointmentId, req.user.id);
    
    if (result.success) {
      logger.info(`Hủy lịch hẹn thành công: ${appointmentId}`);
      res.json(result);
    } else {
      logger.warn(`Hủy lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi hủy lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi hủy lịch hẹn'
    });
  }
});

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
 */
router.put('/:appointmentId/confirm', doctorMiddleware, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    logger.info(`Doctor ${req.user.id} xác nhận lịch hẹn ${appointmentId}`);
    
    const result = await confirmAppointment(appointmentId, req.user.id);
    
    if (result.success) {
      logger.info(`Xác nhận lịch hẹn thành công: ${appointmentId}`);
      res.json(result);
    } else {
      logger.warn(`Xác nhận lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi xác nhận lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi xác nhận lịch hẹn'
    });
  }
});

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
/**
 * Xóa lịch hẹn
 * DELETE /api/calendar/:appointmentId
 */
router.delete('/:appointmentId', adminMiddleware, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    logger.info(`Admin ${req.user.id} xóa lịch hẹn ${appointmentId}`);
    
    const result = await deleteAppointment(appointmentId, req.user.id);
    
    if (result.success) {
      logger.info(`Xóa lịch hẹn thành công: ${appointmentId}`);
      res.json(result);
    } else {
      logger.warn(`Xóa lịch hẹn thất bại: ${result.error}`);
      res.status(400).json(result);
    }
  } catch (error) {
    logger.error(`Lỗi xóa lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi xóa lịch hẹn'
    });
  }
});

module.exports = router;
