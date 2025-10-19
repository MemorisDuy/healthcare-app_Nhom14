const { google } = require('googleapis');
const winston = require('winston');
const dotenv = require('dotenv');

const { 
  createAppointment: createAppointmentModel, 
  getAppointmentsByPatient,
  getAppointmentById,
  updateAppointmentStatus,
  hasAppointmentConflict
} = require('../models/appointment');
const { getPatientByUserId } = require('../models/patient');
const { getDoctorById } = require('../models/doctor');
const { sendAppointmentConfirmation, sendAppointmentReminder } = require('../utils/email');

dotenv.config();

// Tạo logger cho calendar controller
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

// Cấu hình Google Calendar API
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'http://localhost:3000/auth/google/callback'
);

/**
 * Tạo lịch hẹn mới
 */
const createAppointment = async (req, res) => {
  try {
    const { doctorId, dateTime, notes } = req.body;

    // Validate input
    if (!doctorId || !dateTime) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp đầy đủ thông tin bác sĩ và thời gian hẹn'
      });
    }

    const appointmentDateTime = new Date(dateTime);
    if (appointmentDateTime <= new Date()) {
      return res.status(400).json({
        success: false,
        error: 'Thời gian hẹn phải lớn hơn thời điểm hiện tại'
      });
    }

    // Lấy thông tin patient
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    // Lấy thông tin doctor
    const doctor = await getDoctorById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy thông tin bác sĩ'
      });
    }

    // Kiểm tra xung đột lịch hẹn
    const hasConflict = await hasAppointmentConflict(doctorId, appointmentDateTime);
    if (hasConflict) {
      return res.status(409).json({
        success: false,
        error: 'Bác sĩ đã có lịch hẹn trong khoảng thời gian này. Vui lòng chọn thời gian khác.'
      });
    }

    // Tạo appointment trong database
    const appointmentId = await createAppointmentModel(
      patient.patient_id,
      doctorId,
      appointmentDateTime,
      'pending'
    );

    // Tạo event trong Google Calendar (nếu có token)
    let calendarEventId = null;
    try {
      // Trong thực tế, cần lưu access token của user và sử dụng
      // Ở đây chỉ log để demo
      logger.info(`Tạo Google Calendar event cho appointment ${appointmentId}`);
    } catch (calendarError) {
      logger.warn(`Không thể tạo Google Calendar event: ${calendarError.message}`);
    }

    // Gửi email xác nhận
    try {
      await sendAppointmentConfirmation(patient.email, {
        patientName: patient.name,
        doctorName: doctor.name,
        dateTime: appointmentDateTime.toLocaleString('vi-VN'),
        specialization: doctor.specialization
      });
    } catch (emailError) {
      logger.warn(`Không thể gửi email xác nhận: ${emailError.message}`);
    }

    logger.info(`Tạo appointment thành công: ${appointmentId} cho patient ${patient.patient_id}`);

    res.status(201).json({
      success: true,
      message: 'Đặt lịch hẹn thành công! Bạn sẽ nhận được email xác nhận.',
      data: {
        appointmentId,
        patient: {
          name: patient.name,
          email: patient.email
        },
        doctor: {
          name: doctor.name,
          specialization: doctor.specialization
        },
        dateTime: appointmentDateTime.toISOString(),
        status: 'pending',
        calendarEventId
      }
    });

  } catch (err) {
    logger.error(`Lỗi tạo appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Lấy lịch hẹn của patient
 */
const getPatientAppointments = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    // Lấy thông tin patient
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    const result = await getAppointmentsByPatient(patient.patient_id, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Lỗi lấy lịch hẹn patient: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy chi tiết một lịch hẹn
 */
const getAppointmentDetail = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy lịch hẹn'
      });
    }

    // Kiểm tra quyền truy cập
    const patient = await getPatientByUserId(req.user.id);
    if (!patient || appointment.patient_id !== patient.patient_id) {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền truy cập lịch hẹn này'
      });
    }

    res.json({
      success: true,
      data: {
        appointment
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy chi tiết appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Hủy lịch hẹn
 */
const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy lịch hẹn'
      });
    }

    // Kiểm tra quyền truy cập
    const patient = await getPatientByUserId(req.user.id);
    if (!patient || appointment.patient_id !== patient.patient_id) {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền hủy lịch hẹn này'
      });
    }

    // Kiểm tra trạng thái
    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Lịch hẹn đã được hủy trước đó'
      });
    }

    // Cập nhật trạng thái
    const success = await updateAppointmentStatus(appointmentId, 'cancelled');
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Không thể hủy lịch hẹn'
      });
    }

    logger.info(`Appointment ${appointmentId} đã được hủy bởi patient ${patient.patient_id}`);

    res.json({
      success: true,
      message: 'Hủy lịch hẹn thành công'
    });
  } catch (err) {
    logger.error(`Lỗi hủy appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Xác nhận lịch hẹn (chỉ doctor/admin)
 */
const confirmAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy lịch hẹn'
      });
    }

    // Cập nhật trạng thái
    const success = await updateAppointmentStatus(appointmentId, 'confirmed');
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Không thể xác nhận lịch hẹn'
      });
    }

    logger.info(`Appointment ${appointmentId} đã được xác nhận bởi ${req.user.role} ${req.user.id}`);

    res.json({
      success: true,
      message: 'Xác nhận lịch hẹn thành công'
    });
  } catch (err) {
    logger.error(`Lỗi xác nhận appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy URL để authorize Google Calendar
 */
const getGoogleAuthUrl = async (req, res) => {
  try {
    const scopes = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events'
    ];

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      state: req.user.id // Lưu user ID để xử lý sau khi callback
    });

    res.json({
      success: true,
      data: {
        authUrl
      }
    });
  } catch (err) {
    logger.error(`Lỗi tạo Google auth URL: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Xử lý callback từ Google OAuth
 */
const handleGoogleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Authorization code không được cung cấp'
      });
    }

    // Đổi code lấy tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Lưu tokens vào database (trong thực tế)
    // Ở đây chỉ log để demo
    logger.info(`User ${state} đã authorize Google Calendar thành công`);

    res.json({
      success: true,
      message: 'Kết nối Google Calendar thành công! Bây giờ bạn có thể đồng bộ lịch hẹn.',
      data: {
        hasAccess: true
      }
    });
  } catch (err) {
    logger.error(`Lỗi xử lý Google callback: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi kết nối Google Calendar'
    });
  }
};

module.exports = {
  createAppointment,
  getPatientAppointments,
  getAppointmentDetail,
  cancelAppointment,
  confirmAppointment,
  getGoogleAuthUrl,
  handleGoogleCallback
};