const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const winston = require('winston');

dotenv.config();

// Create logger for email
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

// Configure transporter for Gmail SMTP - Create static instance
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false
  }
});

// Function wrapper for backward compatibility
const createTransporter = () => {
  return transporter;
};

/**
 * Send registration confirmation email
 * @param {string} to - Recipient email
 * @param {string} username - Username
 * @returns {Promise<boolean>} Email sending result
 */
const sendWelcomeEmail = async (to, username) => {
  try {
    // eslint-disable-next-line no-unused-vars
    const transporter = createTransporter();
    
    // eslint-disable-next-line no-unused-vars
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: 'Welcome to Healthcare App!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Healthcare App</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Smart Healthcare Management System</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Hello ${username}!</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              Thank you for registering an account with Healthcare App. Your account has been created successfully!
            </p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 20px 0;">
              <h3 style="color: #28a745; margin-top: 0;">Main Features:</h3>
              <ul style="color: #666; line-height: 1.8;">
                <li>Disease prediction from symptoms</li>
                <li>Book appointment with doctor</li>
                <li>Drug information search</li>
                <li>Health consultation chatbot</li>
                <li>Medical records management</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="http://localhost:3000/dashboard" 
                 style="background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                Access Dashboard
              </a>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              If you have any questions, please contact us.<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    // eslint-disable-next-line no-unused-vars
    const result = await transporter.sendMail(mailOptions);
    logger.info(`Welcome email sent successfully to ${to}`);
    return true;
  } catch (error) {
    logger.error(`Error sending welcome email to ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Send appointment confirmation email
 * @param {string} to - Recipient email
 * @param {Object} appointmentData - Appointment information
 * @returns {Promise<boolean>} Email sending result
 */
const sendAppointmentConfirmation = async (to, appointmentData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: 'Appointment Confirmation',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Appointment Confirmed</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Appointment Information</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Patient:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.patientName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Doctor:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.doctorName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Date & Time:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.dateTime}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Specialization:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.specialization}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; font-weight: bold; color: #333;">Status:</td>
                  <td style="padding: 10px; color: #28a745; font-weight: bold;">Confirmed</td>
                </tr>
              </table>
            </div>
            
            <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #856404; margin-top: 0;">Important Notes:</h4>
              <ul style="color: #856404; margin: 0; padding-left: 20px;">
                <li>Please arrive 15 minutes early for registration</li>
                <li>Bring ID card and health insurance card (if any)</li>
                <li>If you need to cancel, please contact 24 hours in advance</li>
              </ul>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Thank you for trusting Healthcare App!<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    // eslint-disable-next-line no-unused-vars
    const result = await transporter.sendMail(mailOptions);
    logger.info(`Appointment confirmation email sent successfully to ${to}`);
    return true;
  } catch (error) {
    logger.error(`Error sending appointment confirmation email to ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Send appointment reminder email
 * @param {string} to - Recipient email
 * @param {Object} appointmentData - Appointment information
 * @returns {Promise<boolean>} Email sending result
 */
const sendAppointmentReminder = async (to, appointmentData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: 'Appointment Reminder',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #ffc107 0%, #fd7e14 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Appointment Reminder</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">You have an upcoming appointment!</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
              <h3 style="color: #ffc107; margin-top: 0;">Appointment Information:</h3>
              <p style="color: #666; margin: 5px 0;"><strong>Patient:</strong> ${appointmentData.patientName}</p>
              <p style="color: #666; margin: 5px 0;"><strong>Doctor:</strong> ${appointmentData.doctorName}</p>
              <p style="color: #666; margin: 5px 0;"><strong>Time:</strong> ${appointmentData.dateTime}</p>
              <p style="color: #666; margin: 5px 0;"><strong>Specialization:</strong> ${appointmentData.specialization}</p>
            </div>
            
            <div style="background: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #0c5460; margin-top: 0;">Suggestions:</h4>
              <ul style="color: #0c5460; margin: 0; padding-left: 20px;">
                <li>Prepare a list of symptoms and questions</li>
                <li>Bring previous test results (if any)</li>
                <li>Note current medications you are taking</li>
              </ul>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Wishing you a smooth appointment!<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    // eslint-disable-next-line no-unused-vars
    const result = await transporter.sendMail(mailOptions);
    logger.info(`Appointment reminder email sent successfully to ${to}`);
    return true;
  } catch (error) {
    logger.error(`Error sending appointment reminder email to ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Send password reset email
 * @param {string} to - Recipient email
 * @param {string} resetToken - Password reset token
 * @returns {Promise<boolean>} Email sending result
 */
const sendPasswordResetEmail = async (to, resetToken) => {
  try {
    const transporter = createTransporter();
    const resetUrl = `http://localhost:3000/reset-password?token=${resetToken}`;
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: 'Reset Password - Healthcare App',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #dc3545 0%, #e83e8c 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Reset Password</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Password Reset Request</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              We received a request to reset your password. 
              If you did not make this request, please ignore this email.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold; font-size: 16px;">
                Reset Password
              </a>
            </div>
            
            <div style="background: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #721c24; margin-top: 0;">Security Notes:</h4>
              <ul style="color: #721c24; margin: 0; padding-left: 20px;">
                <li>This link is only valid for 1 hour</li>
                <li>Do not share this link with anyone</li>
                <li>If you did not request password reset, please ignore this email</li>
              </ul>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              If you have any difficulties, please contact us.<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    // eslint-disable-next-line no-unused-vars
    const result = await transporter.sendMail(mailOptions);
    logger.info(`Password reset email sent successfully to ${to}`);
    return true;
  } catch (error) {
    logger.error(`Error sending password reset email to ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Send notification email to doctor when there is a new appointment
 * @param {string} to - Doctor email
 * @param {Object} appointmentData - Appointment information
 * @returns {Promise<boolean>} Email sending result
 */
const sendNewAppointmentNotification = async (to, appointmentData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: 'Notification: You have a new appointment pending approval',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">New Appointment Pending Approval</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Dear Dr. ${appointmentData.doctorName},</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              You have a new appointment request from a patient that needs to be confirmed. Please check and approve the appointment.
            </p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea; margin: 20px 0;">
              <h3 style="color: #667eea; margin-top: 0;">Appointment Information:</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Patient:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.patientName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Phone:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.patientPhone || 'Not updated'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Email:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.patientEmail}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Appointment Date & Time:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666; font-weight: bold; font-size: 16px;">${appointmentData.dateTime}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Specialization:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.specialization}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; font-weight: bold; color: #333;">Status:</td>
                  <td style="padding: 10px; color: #ffc107; font-weight: bold;">Pending Approval</td>
                </tr>
              </table>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="http://localhost:3000/calendar.html" 
                 style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold; font-size: 16px;">
                Access System to Approve Appointment
              </a>
            </div>
            
            <div style="background: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #0c5460; margin-top: 0;">Instructions:</h4>
              <ul style="color: #0c5460; margin: 0; padding-left: 20px;">
                <li>Log in to Healthcare App system</li>
                <li>Go to "Appointment Management" section</li>
                <li>View details and confirm appointment</li>
                <li>Patient will receive email notification after you approve</li>
              </ul>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Please process this appointment as soon as possible.<br>
              <strong>Healthcare App System</strong>
            </p>
          </div>
        </div>
      `
    };

    // eslint-disable-next-line no-unused-vars
    const result = await transporter.sendMail(mailOptions);
    logger.info(`New appointment notification email sent successfully to doctor ${to}`);
    return true;
  } catch (error) {
    logger.error(`Error sending new appointment notification email to doctor ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Send notification email to patient when doctor approves appointment
 * @param {string} to - Patient email
 * @param {Object} appointmentData - Appointment information
 * @returns {Promise<boolean>} Email sending result
 */
const sendAppointmentApprovedNotification = async (to, appointmentData) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Healthcare App" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: 'Your Appointment Has Been Confirmed by Doctor',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Appointment Confirmed</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Healthcare App</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Congratulations ${appointmentData.patientName}!</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              Your appointment has been confirmed by doctor <strong>${appointmentData.doctorName}</strong>. 
              Please arrive on time for your appointment.
            </p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 20px 0;">
              <h3 style="color: #28a745; margin-top: 0;">Appointment Details:</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Doctor:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.doctorName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">Specialization:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666;">${appointmentData.specialization}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">� Địa chỉ khám:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666; font-weight: bold;">${appointmentData.doctorAddress || 'Vui lòng liên hệ bác sĩ để biết địa chỉ'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">�📅 Ngày giờ:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; color: #666; font-weight: bold; font-size: 16px; color: #28a745;">${appointmentData.dateTime}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; font-weight: bold; color: #333;">Status:</td>
                  <td style="padding: 10px; color: #28a745; font-weight: bold; font-size: 16px;">Confirmed - You can come for examination</td>
                </tr>
              </table>
            </div>
            
            <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h4 style="color: #856404; margin-top: 0;">Important Notes:</h4>
              <ul style="color: #856404; margin: 0; padding-left: 20px;">
                <li><strong>Arrive 15 minutes early</strong> for registration</li>
                <li>Bring <strong>ID card</strong> and <strong>health insurance card</strong> (if any)</li>
                <li>Prepare a list of <strong>symptoms</strong> and <strong>questions</strong> for the doctor</li>
                <li>Bring <strong>previous test results</strong> (if any)</li>
                <li>If you need to <strong>cancel/reschedule</strong>, please notify at least <strong>24 hours</strong> in advance</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="http://localhost:3000/calendar.html" 
                 style="background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                View Appointment Details
              </a>
            </div>
            
            <p style="color: #999; font-size: 14px; text-align: center; margin-top: 30px;">
              Wishing you a smooth appointment!<br>
              <strong>Healthcare App Team</strong>
            </p>
          </div>
        </div>
      `
    };

    // eslint-disable-next-line no-unused-vars
    const result = await transporter.sendMail(mailOptions);
    logger.info(`Appointment approval notification email sent successfully to patient ${to}`);
    return true;
  } catch (error) {
    logger.error(`Error sending appointment approval notification email to patient ${to}: ${error.message}`);
    return false;
  }
};

module.exports = {
  sendWelcomeEmail,
  sendAppointmentConfirmation,
  sendAppointmentReminder,
  sendPasswordResetEmail,
  sendNewAppointmentNotification,
  sendAppointmentApprovedNotification
};