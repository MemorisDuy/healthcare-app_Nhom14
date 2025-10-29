const { google } = require('googleapis');
const winston = require('winston');
const dotenv = require('dotenv');

const {
  createAppointment: createAppointmentModel,
  getAppointmentsByPatient,
  getAppointmentById,
  updateAppointmentStatus: updateAppointmentStatusModel, 
  hasAppointmentConflict,
  getAppointmentsByDoctor, 
  deleteAppointment: deleteAppointmentModel, 
  updateAppointment, 
  getAppointmentStats: getAppointmentStatsModel 
} = require('../models/appointment');
const { getPatientByUserId } = require('../models/patient');
const { getDoctorById } = require('../models/doctor');
const { sendAppointmentConfirmation, sendAppointmentReminder } = require('../utils/email');


dotenv.config();

// Logger 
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
    // Dữ liệu đã được validate bởi middleware
    const { doctorId, dateTime, notes } = req.body;
    const appointmentDateTime = new Date(dateTime); // Chuyển chuỗi ISO thành Date object

    logger.info(`User ${req.user.id} tạo lịch hẹn mới với bác sĩ ${doctorId}`);

    // Lấy patientId từ req.user 
    if (!req.user.patient_id) {
      const patient = await getPatientByUserId(req.user.id);
      if (!patient) {
        return res.status(404).json({ success: false, error: 'Không tìm thấy hồ sơ bệnh nhân' });
      }
      req.user.patient_id = patient.patient_id; // Lưu lại để dùng sau nếu cần
    }

    // Lấy thông tin doctor để gửi email 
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
      req.user.patient_id,
      doctorId,
      appointmentDateTime,
      'pending'
    );

    // Tạo event trong Google Calendar 
    let calendarEventId = null;
    try {
      logger.info(`(Placeholder) Tạo Google Calendar event cho appointment ${appointmentId}`);
    } catch (calendarError) {
      logger.warn(`Không thể tạo Google Calendar event: ${calendarError.message}`);
    }

    // Gửi email xác nhận 
    try {
       const patientInfo = await getPatientByUserId(req.user.id); // Lấy lại email
       if (patientInfo && patientInfo.email) {
            await sendAppointmentConfirmation(patientInfo.email, {
                patientName: patientInfo.name,
                doctorName: doctor.name,
                dateTime: appointmentDateTime.toLocaleString('vi-VN'),
                specialization: doctor.specialization
            });
       }
    } catch (emailError) {
      logger.warn(`Không thể gửi email xác nhận: ${emailError.message}`);
    }

    logger.info(`Tạo appointment thành công: ${appointmentId} cho patient ${req.user.patient_id}`);
    res.status(201).json({
      success: true,
      message: 'Đặt lịch hẹn thành công! Bạn sẽ nhận được email xác nhận.',
      data: {
        appointmentId,
        doctorId,
        patientId: req.user.patient_id,
        dateTime: appointmentDateTime.toISOString(), // Trả về ISO string chuẩn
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
    const { page = 1, limit = 10, status } = req.query; // Nhận status từ query
    logger.info(`User ${req.user.id} lấy danh sách lịch hẹn`);

    // Lấy patientId từ req.user
    if (!req.user.patient_id) {
        const patient = await getPatientByUserId(req.user.id);
        if (!patient) {
            return res.status(404).json({ success: false, error: 'Không tìm thấy hồ sơ bệnh nhân' });
        }
        req.user.patient_id = patient.patient_id;
    }

    // Gọi model 
    const result = await getAppointmentsByPatient(
        req.user.patient_id,
        parseInt(page),
        parseInt(limit),
        status // Truyền status vào model
    );

    logger.info(`Lấy danh sách lịch hẹn thành công cho patient ${req.user.patient_id}: ${result.appointments.length} items`);
    res.json({ success: true, data: result });

  } catch (err) {
    logger.error(`Lỗi lấy lịch hẹn patient ${req.user.id}: ${err.message}`);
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
    logger.info(`User ${req.user.id} (role: ${req.user.role}) lấy chi tiết lịch hẹn ${appointmentId}`);

    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy lịch hẹn'
      });
    }

    // Kiểm tra quyền truy cập 
    let canAccess = false;
    if (req.user.role === 'admin') {
        canAccess = true;
    } else if (req.user.role === 'patient') {
        const patient = await getPatientByUserId(req.user.id);
        if (patient && appointment.patient_id === patient.patient_id) {
            canAccess = true;
        }
    } else if (req.user.role === 'doctor') {
        // (Cần logic lấy doctor_id từ user_id nếu middleware không cung cấp)
        // if (req.user.doctor_id && appointment.doctor_id === req.user.doctor_id) {
        //     canAccess = true;
        // }
         logger.warn(`Kiểm tra quyền truy cập cho doctor ${req.user.id} chưa hoàn chỉnh.`);
         // Tạm thời cho phép doctor xem 
         canAccess = true;
    }


    if (!canAccess) {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền truy cập lịch hẹn này'
      });
    }

    logger.info(`Lấy chi tiết lịch hẹn ${appointmentId} thành công`);
    res.json({
      success: true,
      data: { appointment }
    });
  } catch (err) {
    logger.error(`Lỗi lấy chi tiết appointment ${req.params.appointmentId}: ${err.message}`);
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
    logger.info(`Patient ${req.user.id} hủy lịch hẹn ${appointmentId}`);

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

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Lịch hẹn đã được hủy trước đó'
      });
    }

    // Chỉ cho phép hủy nếu lịch hẹn chưa diễn ra hoặc còn xa

    const success = await updateAppointmentStatusModel(appointmentId, 'cancelled');
    if (!success) {
        // Trường hợp này ít xảy ra nếu getAppointmentById thành công
        logger.error(`Lỗi không mong muốn khi cập nhật status hủy cho ${appointmentId}`);
        return res.status(500).json({ success: false, error: 'Không thể hủy lịch hẹn' });
    }

    logger.info(`Hủy lịch hẹn ${appointmentId} thành công bởi patient ${patient.patient_id}`);
    res.json({
      success: true,
      message: 'Hủy lịch hẹn thành công'
    });
  } catch (err) {
    logger.error(`Lỗi hủy appointment ${req.params.appointmentId}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Xác nhận lịch hẹn
 */
const confirmAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    logger.info(`User ${req.user.id} (role: ${req.user.role}) xác nhận lịch hẹn ${appointmentId}`);

    const appointment = await getAppointmentById(appointmentId);
     if (!appointment) {
       return res.status(404).json({
         success: false,
         error: 'Không tìm thấy lịch hẹn để xác nhận'
       });
     }

    if (appointment.status === 'confirmed') {
        return res.status(400).json({ success: false, error: 'Lịch hẹn đã được xác nhận trước đó' });
    }
    if (appointment.status === 'cancelled') {
        return res.status(400).json({ success: false, error: 'Không thể xác nhận lịch hẹn đã hủy' });
    }


    const success = await updateAppointmentStatusModel(appointmentId, 'confirmed');
    if (!success) {
        logger.error(`Lỗi không mong muốn khi cập nhật status xác nhận cho ${appointmentId}`);
        return res.status(500).json({ success: false, error: 'Không thể xác nhận lịch hẹn' });
    }

    logger.info(`Xác nhận lịch hẹn ${appointmentId} thành công bởi user ${req.user.id}`);
    res.json({
      success: true,
      message: 'Xác nhận lịch hẹn thành công'
    });
  } catch (err) {
    logger.error(`Lỗi xác nhận appointment ${req.params.appointmentId}: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

// Các hàm Google Auth 
const getGoogleAuthUrl = async (req, res) => {
  try {
    logger.info(`User ${req.user.id} yêu cầu URL xác thực Google Calendar`);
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
      data: { authUrl }
    });
  } catch (err) {
    logger.error(`Lỗi tạo Google auth URL: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

const handleGoogleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;
    logger.info(`User xử lý callback Google Calendar (state: ${state})`);
    if (!code) {
      logger.warn('Google callback không có authorization code');
      return res.status(400).send('Authorization code không được cung cấp'); // Trả về text/html thay vì JSON
    }
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    logger.info(`User ${state} đã authorize Google Calendar thành công. Tokens: ${JSON.stringify(tokens)}`);


    // Chuyển hướng người dùng về trang calendar thành công
    res.redirect('/calendar?google_sync=success'); // Chuyển hướng thay vì trả JSON

  } catch (err) {
    logger.error(`Lỗi xử lý Google callback: ${err.message}`);
     // Chuyển hướng người dùng về trang calendar báo lỗi
    res.redirect('/calendar?google_sync=error'); // Chuyển hướng thay vì trả JSON
  }
};


/**
 * Đổi lịch hẹn
 */
const rescheduleAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { dateTime, duration } = req.body; // Nhận dateTime chuẩn
    const newDateTime = new Date(dateTime); // Chuyển thành Date object

    logger.info(`User ${req.user.id} đổi lịch hẹn ${appointmentId} thành ${dateTime}`);

    // Kiểm tra quyền
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
        return res.status(404).json({ success: false, error: 'Không tìm thấy lịch hẹn' });
    }

    const patient = await getPatientByUserId(req.user.id);
     if (req.user.role === 'patient' && (!patient || appointment.patient_id !== patient.patient_id)) {
       return res.status(403).json({ success: false, error: 'Không có quyền đổi lịch hẹn này' });
     }

    // Kiểm tra trạng thái có cho phép đổi không 
     if (['cancelled', 'completed'].includes(appointment.status)) {
         return res.status(400).json({ success: false, error: `Không thể đổi lịch hẹn ở trạng thái ${appointment.status}` });
     }


    // Kiểm tra xung đột lịch mới
    const hasConflict = await hasAppointmentConflict(appointment.doctor_id, newDateTime, appointmentId); // Loại trừ chính nó
    if (hasConflict) {
        return res.status(409).json({ success: false, error: 'Thời gian mới trùng với lịch hẹn khác của bác sĩ' });
    }

    // Cập nhật lịch hẹn trong DB
    const success = await updateAppointment(appointmentId, {
        date_time: newDateTime,
        status: 'pending' // Reset status về pending khi đổi lịch? Hoặc giữ nguyên?
        // duration: duration
    });

    if (success) {
      logger.info(`Đổi lịch hẹn ${appointmentId} thành công`);
      res.json({ success: true, message: 'Đổi lịch hẹn thành công' });
    } else {
      // Trường hợp này ít xảy ra nếu getAppointmentById thành công
      logger.error(`Lỗi không mong muốn khi cập nhật đổi lịch cho ${appointmentId}`);
      res.status(500).json({ success: false, error: 'Đổi lịch hẹn thất bại' });
    }
  } catch (error) {
    logger.error(`Lỗi đổi lịch hẹn ${req.params.appointmentId}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi đổi lịch hẹn'
    });
  }
};

/**
 * Lấy thống kê lịch hẹn
 */
const getAppointmentStats = async (req, res) => {
  try {
    logger.info(`User ${req.user.id} (role: ${req.user.role}) lấy thống kê lịch hẹn`);

    const result = await getAppointmentStatsModel(); // Gọi hàm thống kê tổng quát

    logger.info(`Lấy thống kê lịch hẹn thành công`);
    res.json({ success: true, data: result });
  } catch (error) {
    logger.error(`Lỗi lấy thống kê lịch hẹn: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy thống kê lịch hẹn'
    });
  }
};

/**
 * Lấy lịch sử lịch hẹn 
 */
const getAppointmentHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    logger.info(`User ${req.user.id} lấy lịch sử lịch hẹn`);

    if (!req.user.patient_id) {
        const patient = await getPatientByUserId(req.user.id);
         if (!patient) {
             return res.status(404).json({ success: false, error: 'Không tìm thấy hồ sơ bệnh nhân' });
         }
        req.user.patient_id = patient.patient_id;
    }

    // Tạm thời lấy các lịch đã hủy hoặc hoàn thành
    const resultCompleted = await getAppointmentsByPatient(req.user.patient_id, parseInt(page), parseInt(limit), 'completed');
    const resultCancelled = await getAppointmentsByPatient(req.user.patient_id, parseInt(page), parseInt(limit), 'cancelled');

    const combinedAppointments = [...resultCompleted.appointments, ...resultCancelled.appointments];
    combinedAppointments.sort((a, b) => new Date(b.date_time) - new Date(a.date_time)); // Sắp xếp lại

    logger.info(`Lấy lịch sử lịch hẹn thành công cho patient ${req.user.patient_id}: ${combinedAppointments.length} items`);
    res.json({ success: true, data: { appointments: combinedAppointments, pagination: { note: 'Pagination needs fix' } } });
  } catch (error) {
    logger.error(`Lỗi lấy lịch sử lịch hẹn cho user ${req.user.id}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy lịch sử lịch hẹn'
    });
  }
};

/**
 * Xuất lịch hẹn
 */
const exportAppointments = async (req, res) => {
  try {
    const { format = 'csv', startDate, endDate } = req.query;
    logger.info(`User ${req.user.id} yêu cầu xuất lịch hẹn (format: ${format})`);

    if (!req.user.patient_id) {
        const patient = await getPatientByUserId(req.user.id);
         if (!patient) {
             return res.status(404).json({ success: false, error: 'Không tìm thấy hồ sơ bệnh nhân' });
         }
        req.user.patient_id = patient.patient_id;
    }
    const appointmentsData = await getAppointmentsByPatient(req.user.patient_id, 1, 9999, null /*, startDate, endDate*/);

    if (format === 'csv') {
        logger.warn(`Logic xuất CSV chưa được triển khai.`);
        res.status(501).json({ success: false, error: 'Chức năng xuất CSV đang phát triển' });
    } else if (format === 'pdf') {
         logger.warn(`Logic xuất PDF chưa được triển khai.`);
         res.status(501).json({ success: false, error: 'Chức năng xuất PDF đang phát triển' });
    } else {
         return res.status(400).json({ success: false, error: 'Định dạng xuất không hợp lệ' });
    }

    // Nếu export thành công:
    // res.setHeader('Content-Type', contentType);
    // res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    // res.send(fileBuffer);

  } catch (error) {
    logger.error(`Lỗi xuất lịch hẹn cho user ${req.user.id}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi xuất lịch hẹn'
    });
  }
};

/**
 * Lấy khung giờ trống
 */
const getAvailableTimeSlots = async (req, res) => {
  try {
    // Dữ liệu đã được validate bởi middleware
    const { doctorId, date } = req.query;
    logger.info(`User ${req.user.id} lấy khung giờ trống cho bác sĩ ${doctorId} ngày ${date}`);

    const slots = ["09:00", "10:00", "11:00", "14:00", "15:00"];
    logger.warn(`getAvailableTimeSlots đang trả về dữ liệu giả.`);

    logger.info(`Lấy khung giờ trống thành công cho doctor ${doctorId}: ${slots.length} slots`);
    res.json({ success: true, data: { slots } });
  } catch (error) {
    logger.error(`Lỗi lấy khung giờ trống cho doctor ${req.query.doctorId}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy khung giờ trống'
    });
  }
};

/**
 * Đồng bộ với Google Calendar 
 */
const syncWithGoogleCalendar = async (req, res) => {
  try {
    logger.info(`User ${req.user.id} yêu cầu đồng bộ với Google Calendar`);
    // 1. Lấy Google tokens đã lưu của user từ DB
    // 2. Gọi Google Calendar API để lấy events
    // 3. Lấy appointments từ DB
    // 4. So sánh và tạo/cập nhật events/appointments
    logger.warn(`Chức năng đồng bộ Google Calendar chưa được triển khai.`);
    res.status(501).json({ success: false, error: 'Chức năng chưa được triển khai' });

  } catch (error) {
    logger.error(`Lỗi đồng bộ Google Calendar cho user ${req.user.id}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi đồng bộ Google Calendar'
    });
  }
};

/**
 * Lấy danh sách lịch hẹn của bác sĩ
 */
const getDoctorAppointments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, date } = req.query;
    logger.info(`Doctor ${req.user.id} lấy danh sách lịch hẹn`);

    const doctor_id = req.user.doctor_id; 
    if (!doctor_id) {
         logger.error(`Không thể lấy doctor_id cho user ${req.user.id}`);
         return res.status(403).json({ success: false, error: 'Không tìm thấy hồ sơ bác sĩ liên kết với tài khoản này' });
    }

    const result = await getAppointmentsByDoctor(
        doctor_id,
        parseInt(page),
        parseInt(limit)
        // status,
        // date
    );

    logger.info(`Lấy danh sách lịch hẹn cho bác sĩ ${doctor_id} thành công: ${result.appointments.length} items`);
    res.json({ success: true, data: result });
  } catch (error) {
    logger.error(`Lỗi lấy danh sách lịch hẹn bác sĩ (ID: ${req.user.doctor_id}): ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy danh sách lịch hẹn bác sĩ'
    });
  }
};

/**
 * Cập nhật trạng thái lịch hẹn 
 */
const updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status, notes } = req.body; // Dữ liệu đã được validate
    logger.info(`User ${req.user.id} (role: ${req.user.role}) cập nhật trạng thái lịch hẹn ${appointmentId} thành ${status}`);

    // Kiểm tra quyền 
    const appointment = await getAppointmentById(appointmentId);
     if (!appointment) {
       return res.status(404).json({ success: false, error: 'Không tìm thấy lịch hẹn' });
     }

    // Tạm thời chỉ cập nhật status
    const success = await updateAppointmentStatusModel(appointmentId, status);

    if (success) {
      logger.info(`Cập nhật trạng thái lịch hẹn ${appointmentId} thành ${status} thành công`);
      res.json({ success: true, message: 'Cập nhật trạng thái thành công' });
    } else {
      // Trường hợp này ít xảy ra
      logger.error(`Lỗi không mong muốn khi cập nhật trạng thái cho ${appointmentId}`);
      res.status(500).json({ success: false, error: 'Cập nhật thất bại' });
    }
  } catch (error) {
    logger.error(`Lỗi cập nhật trạng thái lịch hẹn ${req.params.appointmentId}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi cập nhật trạng thái lịch hẹn'
    });
  }
};

/**
 * Xóa lịch hẹn 
 */
const deleteAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    logger.info(`Admin ${req.user.id} xóa lịch hẹn ${appointmentId}`);

    const success = await deleteAppointmentModel(appointmentId);

    if (success) {
      logger.info(`Xóa lịch hẹn ${appointmentId} thành công`);
      res.json({ success: true, message: 'Xóa lịch hẹn thành công' });
    } else {
      logger.warn(`Xóa lịch hẹn ${appointmentId} thất bại (không tìm thấy)`);
      res.status(404).json({ success: false, error: 'Không tìm thấy lịch hẹn để xóa' });
    }
  } catch (error) {
    logger.error(`Lỗi xóa lịch hẹn ${req.params.appointmentId}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi xóa lịch hẹn'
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
  handleGoogleCallback,
  rescheduleAppointment,
  getAppointmentStats,
  getAppointmentHistory,
  exportAppointments,
  getAvailableTimeSlots,
  syncWithGoogleCalendar,
  getDoctorAppointments,
  updateAppointmentStatus,
  deleteAppointment
};