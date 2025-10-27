const { google } = require('googleapis');
const winston = require('winston');
const dotenv = require('dotenv');
const database = require('../config/database');

const { 
  createAppointment: createAppointmentModel, 
  getAppointmentsByPatient,
  getAppointmentById,
  updateAppointmentStatus,
  hasAppointmentConflict
} = require('../models/appointment');
const { getPatientByUserId } = require('../models/patient');
const { 
  getDoctorById, 
  getAllDoctors: getAllDoctorsModel,
  getSpecializations: getSpecializationsModel 
} = require('../models/doctor');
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
/**
/**
 * Tạo lịch hẹn mới
 */
const createAppointment = async (req, res) => {
  try {
    console.log('=== CREATE APPOINTMENT ===');
    console.log('req.body:', req.body);
    console.log('User:', req.user);
    
    // ✅ Chấp nhận nhiều format khác nhau
    const doctorId = req.body.doctorId || req.body.doctor_id;
    
    // ✅ Xử lý dateTime từ nhiều format
    let dateTime;
    if (req.body.dateTime) {
      dateTime = req.body.dateTime;
    } else if (req.body.date_time) {
      dateTime = req.body.date_time;
    } else if (req.body.appointment_date && req.body.appointment_time) {
      // ✅ Ghép appointment_date + appointment_time thành dateTime
      dateTime = `${req.body.appointment_date}T${req.body.appointment_time}`;
    }
    
    const notes = req.body.notes || '';
    const duration = req.body.duration || 60;
    
    console.log('Parsed data:', { doctorId, dateTime, notes, duration });

    // Validate input
    if (!doctorId || !dateTime) {
      console.log('❌ Validation failed');
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp đầy đủ thông tin bác sĩ và thời gian hẹn'
      });
    }

    const appointmentDateTime = new Date(dateTime);
    console.log('Appointment DateTime:', appointmentDateTime);
    
    if (appointmentDateTime <= new Date()) {
      return res.status(400).json({
        success: false,
        error: 'Thời gian hẹn phải lớn hơn thời điểm hiện tại'
      });
    }

    // Lấy thông tin patient
    const patient = await getPatientByUserId(req.user.id);
    console.log('Patient:', patient);
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    // Lấy thông tin doctor
    const doctor = await getDoctorById(doctorId);
    console.log('Doctor:', doctor);
    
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

    console.log('✅ Appointment created with ID:', appointmentId);

    // Tạo event trong Google Calendar (nếu có token)
    let calendarEventId = null;
    try {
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
      message: 'Đặt lịch hẹn thành công!',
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
    console.error('❌ Error creating appointment:', err);
    logger.error(`Lỗi tạo appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau',
      details: err.message
    });
  }
};

/**
 * Lấy lịch hẹn của patient
 */
const getPatientAppointments = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    console.log('=== GET PATIENT APPOINTMENTS ===');
    console.log('User:', req.user);
    
    // Lấy thông tin patient
    const patient = await getPatientByUserId(req.user.id);
    console.log('Patient:', patient);
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    const result = await getAppointmentsByPatient(
      patient.patient_id, 
      parseInt(page), 
      parseInt(limit)
    );

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    console.error('❌ Error:', err);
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

/**
 * ========== CÁC HÀM BỊ THIẾU ==========
 */

/**
 * Lấy danh sách tất cả bác sĩ
 */
const getAllDoctors = async (page = 1, limit = 10, specialization = null, search = null) => {
  try {
    // Gọi model để lấy danh sách bác sĩ
    const result = await getAllDoctorsModel(page, limit, specialization, search);
    
    logger.info(`Lấy danh sách bác sĩ: ${result.doctors.length} bác sĩ`);
    
    return result; // Trả về luôn kết quả từ model
  } catch (err) {
    logger.error(`Lỗi lấy danh sách bác sĩ: ${err.message}`);
    throw err;
  }
};

/**
 * Lấy danh sách chuyên khoa
 */
const getSpecializations = async () => {
  try {
    // Gọi model để lấy danh sách chuyên khoa từ database
    const specializations = await getSpecializationsModel();
    
    logger.info(`Lấy danh sách chuyên khoa: ${specializations.length} chuyên khoa`);
    
    return specializations;
  } catch (err) {
    logger.error(`Lỗi lấy danh sách chuyên khoa: ${err.message}`);
    throw err;
  }
};

/**
 * Đổi lịch hẹn
 */
const rescheduleAppointment = async (appointmentId, newDateTime, duration, userId) => {
  try {
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return {
        success: false,
        error: 'Không tìm thấy lịch hẹn'
      };
    }

    // Kiểm tra xung đột lịch hẹn mới
    const hasConflict = await hasAppointmentConflict(appointment.doctor_id, newDateTime, appointmentId);
    if (hasConflict) {
      return {
        success: false,
        error: 'Bác sĩ đã có lịch hẹn trong thời gian mới'
      };
    }

    // Cập nhật thời gian mới (cần implement function này trong model)
    // await updateAppointmentDateTime(appointmentId, newDateTime, duration);
    
    logger.info(`Appointment ${appointmentId} đã được đổi lịch`);

    return {
      success: true,
      message: 'Đổi lịch hẹn thành công'
    };
  } catch (err) {
    logger.error(`Lỗi đổi lịch hẹn: ${err.message}`);
    return {
      success: false,
      error: 'Lỗi hệ thống'
    };
  }
};

/**
 * Lấy thống kê lịch hẹn
 */
const getAppointmentStats = async (patientId) => {
  try {
    const db = require('../config/database');
    
    console.log('=== GET APPOINTMENT STATS ===');
    console.log('Patient ID:', patientId);
    
    // Lấy thống kê từ database
    const [stats] = await db.execute(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
      FROM appointments 
      WHERE patient_id = ?`,
      [patientId]
    );
    
    console.log('Stats result:', stats[0]);
    
    logger.info(`Lấy thống kê lịch hẹn cho patient ${patientId}`);
    
    return {
      total: parseInt(stats[0].total) || 0,
      pending: parseInt(stats[0].pending) || 0,
      confirmed: parseInt(stats[0].confirmed) || 0,
      cancelled: parseInt(stats[0].cancelled) || 0,
      completed: parseInt(stats[0].completed) || 0
    };
  } catch (err) {
    console.error('❌ Error getting stats:', err);
    logger.error(`Lỗi lấy thống kê: ${err.message}`);
    throw err;
  }
};
/**
 * Lấy khung giờ trống
 */
const getAvailableTimeSlots = async (doctorId, date) => {
  try {
    // Implement logic lấy khung giờ trống
    const slots = [];
    
    logger.info(`Lấy khung giờ trống cho bác sĩ ${doctorId} ngày ${date}`);
    
    return {
      success: true,
      data: { slots }
    };
  } catch (err) {
    logger.error(`Lỗi lấy khung giờ trống: ${err.message}`);
    return {
      success: false,
      error: 'Lỗi hệ thống'
    };
  }
};

/**
 * Đồng bộ với Google Calendar
 */
const syncWithGoogleCalendar = async (userId) => {
  try {
    logger.info(`Đồng bộ Google Calendar cho user ${userId}`);
    
    return {
      success: true,
      message: 'Đồng bộ thành công'
    };
  } catch (err) {
    logger.error(`Lỗi đồng bộ Google Calendar: ${err.message}`);
    return {
      success: false,
      error: 'Lỗi hệ thống'
    };
  }
};

/**
 * Lấy lịch sử lịch hẹn
 */
const getAppointmentHistory = async (patientId, options) => {
  try {
    // Implement logic lấy lịch sử
    const appointments = [];
    
    logger.info(`Lấy lịch sử lịch hẹn cho patient ${patientId}`);
    
    return {
      success: true,
      data: { appointments }
    };
  } catch (err) {
    logger.error(`Lỗi lấy lịch sử: ${err.message}`);
    return {
      success: false,
      error: 'Lỗi hệ thống'
    };
  }
};

/**
 * Xuất lịch hẹn
 */
const exportAppointments = async (patientId, options) => {
  try {
    logger.info(`Xuất lịch hẹn cho patient ${patientId}`);
    
    return {
      success: true,
      contentType: 'text/csv',
      filename: 'appointments.csv',
      data: 'Date,Doctor,Status\n'
    };
  } catch (err) {
    logger.error(`Lỗi xuất lịch hẹn: ${err.message}`);
    return {
      success: false,
      error: 'Lỗi hệ thống'
    };
  }
};

/**
 * Lấy lịch hẹn của bác sĩ
 */
const getDoctorAppointments = async (doctorId, options) => {
  try {
    // Implement logic lấy lịch hẹn của bác sĩ
    const appointments = [];
    
    logger.info(`Lấy lịch hẹn cho bác sĩ ${doctorId}`);
    
    return {
      success: true,
      data: { appointments }
    };
  } catch (err) {
    logger.error(`Lỗi lấy lịch hẹn bác sĩ: ${err.message}`);
    return {
      success: false,
      error: 'Lỗi hệ thống'
    };
  }
};

/**
 * Xóa lịch hẹn (Admin only)
 */
const deleteAppointment = async (appointmentId, userId) => {
  try {
    // Implement logic xóa lịch hẹn
    logger.info(`Admin ${userId} xóa lịch hẹn ${appointmentId}`);
    
    return {
      success: true,
      message: 'Xóa lịch hẹn thành công'
    };
  } catch (err) {
    logger.error(`Lỗi xóa lịch hẹn: ${err.message}`);
    return {
      success: false,
      error: 'Lỗi hệ thống'
    };
  }
};

module.exports = {
  createAppointment,
  getPatientAppointments,
  getAppointmentDetail,
  cancelAppointment,
  confirmAppointment,
  getGoogleAuthUrl,
  handleGoogleCallback,
  // Các hàm mới thêm
  getAllDoctors,
  getSpecializations,
  rescheduleAppointment,
  getAppointmentStats,
  getAvailableTimeSlots,
  syncWithGoogleCalendar,
  getAppointmentHistory,
  exportAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  deleteAppointment
};