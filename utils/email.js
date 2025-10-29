const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const winston = require('winston');

dotenv.config();

// Tạo logger cho email
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/email.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Cấu hình transporter cho Gmail SMTP
const createTransporter = () => {
  return nodemailer.createTransporter({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

/**
 * Gửi email xác nhận đăng ký
 * @param {string} to - Email người nhận
 * @param {string} username - Tên người dùng
 * @returns {Promise<boolean>} Kết quả gửi email
 */
const sendWelcomeEmail = async (to, username) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: '🎉 Chào mừng đến với Healthcare App!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">🏥 Healthcare App</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Hệ thống Quản lý Y tế Thông minh</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Xin chào ${username}! 👋</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              Cảm ơn bạn đã đăng ký tài khoản tại Healthcare App. Tài khoản của bạn đã được tạo thành công!
            </p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 20px 0;">
              <h3 style="color: #28a745; margin-top: 0;">✨ Các tính năng chính:</h3>
              <ul style="color: #666; line-height: 1.8;">
                <li>🔍 Dự đoán bệnh từ triệu chứng</li>
                <li>📅 Đặt lịch hẹn với bác sĩ</li>
                <li>💊 Tra cứu thông tin thuốc</li>
                <li>🤖 Chatbot tư vấn sức khỏe</li>
                <li>📊 Quản lý hồ sơ bệnh án</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="http://localhost:3000/dashboard" 
                 style="background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                🚀 Truy cập Dashboard
              </a>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Nếu bạn có bất kỳ câu hỏi nào, vui lòng liên hệ với chúng tôi.<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    logger.info(`Email chào mừng đã gửi thành công đến ${to}`);
    return true;
  } catch (error) {
    logger.error(`Lỗi gửi email chào mừng đến ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Gửi email xác nhận lịch hẹn
 * @param {string} to - Email người nhận
 * @param {Object} appointmentData - Thông tin lịch hẹn
 * @returns {Promise<boolean>} Kết quả gửi email
 */
const sendAppointmentConfirmation = async (to, appointmentData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: '📅 Xác nhận lịch hẹn khám bệnh',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">📅 Lịch hẹn đã được xác nhận</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Thông tin lịch hẹn</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">👤 Bệnh nhân:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.patientName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">👨‍⚕️ Bác sĩ:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.doctorName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">📅 Ngày giờ:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.dateTime}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">🏥 Chuyên khoa:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.specialization}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; font-weight: bold; color: #333;">📋 Trạng thái:</td>
                  <td style="padding: 10px; color: #28a745; font-weight: bold;">✅ Đã xác nhận</td>
                </tr>
              </table>
            </div>
            
            <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #856404; margin-top: 0;">⚠️ Lưu ý quan trọng:</h4>
              <ul style="color: #856404; margin: 0; padding-left: 20px;">
                <li>Vui lòng đến trước 15 phút để làm thủ tục</li>
                <li>Mang theo CMND/CCCD và thẻ BHYT (nếu có)</li>
                <li>Nếu cần hủy lịch, vui lòng liên hệ trước 24h</li>
              </ul>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Cảm ơn bạn đã tin tưởng Healthcare App!<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    logger.info(`Email xác nhận lịch hẹn đã gửi thành công đến ${to}`);
    return true;
  } catch (error) {
    logger.error(`Lỗi gửi email xác nhận lịch hẹn đến ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Gửi email nhắc nhở lịch hẹn
 * @param {string} to - Email người nhận
 * @param {Object} appointmentData - Thông tin lịch hẹn
 * @returns {Promise<boolean>} Kết quả gửi email
 */
const sendAppointmentReminder = async (to, appointmentData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: '⏰ Nhắc nhở lịch hẹn khám bệnh',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #ffc107 0%, #fd7e14 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">⏰ Nhắc nhở lịch hẹn</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Bạn có lịch hẹn sắp tới!</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
              <h3 style="color: #ffc107; margin-top: 0;">📅 Thông tin lịch hẹn:</h3>
              <p style="color: #666; margin: 5px 0;"><strong>Bệnh nhân:</strong> ${appointmentData.patientName}</p>
              <p style="color: #666; margin: 5px 0;"><strong>Bác sĩ:</strong> ${appointmentData.doctorName}</p>
              <p style="color: #666; margin: 5px 0;"><strong>Thời gian:</strong> ${appointmentData.dateTime}</p>
              <p style="color: #666; margin: 5px 0;"><strong>Chuyên khoa:</strong> ${appointmentData.specialization}</p>
            </div>
            
            <div style="background: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #0c5460; margin-top: 0;">💡 Gợi ý:</h4>
              <ul style="color: #0c5460; margin: 0; padding-left: 20px;">
                <li>Chuẩn bị danh sách triệu chứng và câu hỏi</li>
                <li>Mang theo kết quả xét nghiệm cũ (nếu có)</li>
                <li>Ghi chú các loại thuốc đang sử dụng</li>
              </ul>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Chúc bạn có một buổi khám bệnh thuận lợi!<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    logger.info(`Email nhắc nhở lịch hẹn đã gửi thành công đến ${to}`);
    return true;
  } catch (error) {
    logger.error(`Lỗi gửi email nhắc nhở lịch hẹn đến ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Gửi email đặt lại mật khẩu
 * @param {string} to - Email người nhận
 * @param {string} resetToken - Token đặt lại mật khẩu
 * @returns {Promise<boolean>} Kết quả gửi email
 */
const sendPasswordResetEmail = async (to, resetToken) => {
  try {
    const transporter = createTransporter();
    const resetUrl = `http://localhost:3000/reset-password?token=${resetToken}`;
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: '🔐 Đặt lại mật khẩu - Healthcare App',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #dc3545 0%, #e83e8c 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">🔐 Đặt lại mật khẩu</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Yêu cầu đặt lại mật khẩu</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. 
              Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold; font-size: 16px;">
                🔑 Đặt lại mật khẩu
              </a>
            </div>
            
            <div style="background: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #721c24; margin-top: 0;">⚠️ Lưu ý bảo mật:</h4>
              <ul style="color: #721c24; margin: 0; padding-left: 20px;">
                <li>Link này chỉ có hiệu lực trong 1 giờ</li>
                <li>Không chia sẻ link này với bất kỳ ai</li>
                <li>Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này</li>
              </ul>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Nếu bạn gặp khó khăn, vui lòng liên hệ với chúng tôi.<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    logger.info(`Email đặt lại mật khẩu đã gửi thành công đến ${to}`);
    return true;
  } catch (error) {
    logger.error(`Lỗi gửi email đặt lại mật khẩu đến ${to}: ${error.message}`);
    return false;
  }
};

module.exports = {
  sendWelcomeEmail,
  sendAppointmentConfirmation,
  sendAppointmentReminder,
  sendPasswordResetEmail,
  createTransporter
};