const { google } = require('googleapis');
const winston = require('winston');
const dotenv = require('dotenv');

const { 
  createAppointment: createAppointmentModel, 
  getAppointmentsByPatient,
  getAppointmentById,
  updateAppointmentStatus,
  hasAppointmentConflict,
  deleteAppointment
} = require('../models/appointment');
const { getPatientByUserId } = require('../models/patient');
const { getDoctorById } = require('../models/doctor');
const { 
  sendAppointmentApprovedNotification 
} = require('../utils/email');

dotenv.config();

// Create logger for calendar controller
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

// Configure Google Calendar API
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'http://localhost:3000/auth/google/callback'
);

/**
 * Create new appointment
 */
const createAppointment = async (req, res) => {
  try {
    const { doctorId, dateTime, patient_email: patientEmail, patient_phone: patientPhone } = req.body;

    // Validate input
    if (!doctorId || !dateTime) {
      return res.status(400).json({
        success: false,
        error: 'Please provide doctor information and appointment time'
      });
    }
    
    // Validate patient contact info
    if (!patientEmail || !patientPhone) {
      return res.status(400).json({
        success: false,
        error: 'Please provide email and phone number to receive confirmation notification'
      });
    }

    const appointmentDateTime = new Date(dateTime);
    if (appointmentDateTime <= new Date()) {
      return res.status(400).json({
        success: false,
        error: 'Appointment time must be greater than current time'
      });
    }

    // Get patient information
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient record not found'
      });
    }

    // Get doctor information
    const doctor = await getDoctorById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: 'Doctor information not found'
      });
    }

    // Check appointment conflict
    const hasConflict = await hasAppointmentConflict(doctorId, appointmentDateTime);
    if (hasConflict) {
      return res.status(409).json({
        success: false,
        error: 'Doctor already has appointment in this time period. Please choose another time.'
      });
    }

    // Create appointment in database with patient contact information
    const appointmentId = await createAppointmentModel(
      patient.patient_id,
      doctorId,
      appointmentDateTime,
      'pending',
      patientEmail,
      patientPhone
    );

    logger.info(`Appointment created successfully: ${appointmentId} for patient ${patient.patient_id} - Email: ${patientEmail}, Phone: ${patientPhone}`);

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully! Doctor will review and confirm appointment. You will receive confirmation email at ' + patientEmail,
      data: {
        appointmentId,
        patient: {
          name: patient.name,
          contact_email: patientEmail,
          contact_phone: patientPhone
        },
        doctor: {
          name: doctor.name,
          specialization: doctor.specialization
        },
        dateTime: appointmentDateTime.toISOString(),
        status: 'pending',
        note: 'Appointment is pending doctor confirmation. You will receive email notification at ' + patientEmail + ' when doctor approves appointment.'
      }
    });

  } catch (err) {
    logger.error(`Error creating appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error, please try again later'
    });
  }
};

/**
 * Get patient appointments
 */
const getPatientAppointments = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    // Get patient information
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient record not found'
      });
    }

    const result = await getAppointmentsByPatient(patient.patient_id, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Error getting patient appointments: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get appointment details
 */
const getAppointmentDetail = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }

    // Check access permission
    const patient = await getPatientByUserId(req.user.id);
    if (!patient || appointment.patient_id !== patient.patient_id) {
      return res.status(403).json({
        success: false,
        error: 'No permission to access this appointment'
      });
    }

    res.json({
      success: true,
      data: {
        appointment
      }
    });
  } catch (err) {
    logger.error(`Error getting appointment details: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Cancel appointment
 */
const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }

    // Check access permission
    const patient = await getPatientByUserId(req.user.id);
    if (!patient || appointment.patient_id !== patient.patient_id) {
      return res.status(403).json({
        success: false,
        error: 'No permission to cancel this appointment'
      });
    }

    // Check status
    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Appointment already cancelled'
      });
    }

    // Update status
    const success = await updateAppointmentStatus(appointmentId, 'cancelled');
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Cannot cancel appointment'
      });
    }

    logger.info(`Appointment ${appointmentId} cancelled by patient ${patient.patient_id}`);

    res.json({
      success: true,
      message: 'Appointment cancelled successfully'
    });
  } catch (err) {
    logger.error(`Error cancelling appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Confirm appointment (doctor/admin only)
 */
const confirmAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }

    // Check current status
    if (appointment.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        error: 'Appointment already confirmed'
      });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Appointment already cancelled, cannot confirm'
      });
    }

    // Update status
    const success = await updateAppointmentStatus(appointmentId, 'confirmed');
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Cannot confirm appointment'
      });
    }

    // Get patient and doctor information to send email
    const patient = await getPatientByUserId(appointment.patient_user_id);
    const doctor = await getDoctorById(appointment.doctor_id);

    // Send email notification to patient that appointment has been approved
    // USE patient_email from appointments table (email patient entered)
    if (patient && doctor && appointment.patient_email) {
      try {
        const appointmentDateTime = new Date(appointment.date_time);
        await sendAppointmentApprovedNotification(appointment.patient_email, {
          patientName: patient.name,
          doctorName: doctor.name,
          specialization: doctor.specialization,
          doctorContact: doctor.contact || 'Contact clinic',
          doctorAddress: doctor.address || 'Please contact doctor for address',
          dateTime: appointmentDateTime.toLocaleString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          patientPhone: appointment.patient_phone
        });
        logger.info(`Appointment approval email sent to patient ${appointment.patient_email} (Phone: ${appointment.patient_phone})`);
      } catch (emailError) {
        logger.warn(`Cannot send appointment approval email: ${emailError.message}`);
      }
    } else if (!appointment.patient_email) {
      logger.warn(`Appointment ${appointmentId} has no patient email, cannot send notification`);
    }

    logger.info(`Appointment ${appointmentId} confirmed by ${req.user.role} ${req.user.id}`);

    res.json({
      success: true,
      message: 'Appointment confirmed successfully! Patient has received email notification.',
      data: {
        appointmentId,
        status: 'confirmed',
        patientNotified: patient && doctor ? true : false
      }
    });
  } catch (err) {
    logger.error(`Error confirming appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Delete appointment permanently
 * - Patient: Can only delete their own CANCELLED appointments
 * - Doctor/Admin: Can delete any appointment
 */
const deleteAppointmentController = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    
    const appointment = await getAppointmentById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
    }

    // Check delete permission
    if (req.user.role === 'patient') {
      // Patient can only delete their own CANCELLED appointments
      const patient = await getPatientByUserId(req.user.id);
      
      if (!patient || appointment.patient_id !== patient.patient_id) {
        return res.status(403).json({
          success: false,
          error: 'No permission to delete this appointment'
        });
      }

      if (appointment.status !== 'cancelled') {
        return res.status(400).json({
          success: false,
          error: 'Can only delete cancelled appointments. Please cancel appointment before deleting.'
        });
      }
    }
    // Doctor/Admin can delete any appointment (no additional check needed)

    // Delete appointment
    const success = await deleteAppointment(appointmentId);
    if (!success) {
      return res.status(500).json({
        success: false,
        error: 'Cannot delete appointment'
      });
    }

    logger.info(`Appointment ${appointmentId} deleted by ${req.user.role} ${req.user.id}`);

    res.json({
      success: true,
      message: 'Appointment deleted successfully'
    });
  } catch (err) {
    logger.error(`Error deleting appointment: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get URL to authorize Google Calendar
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
      state: req.user.id // Save user ID to process after callback
    });

    res.json({
      success: true,
      data: {
        authUrl
      }
    });
  } catch (err) {
    logger.error(`Error creating Google auth URL: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Handle callback from Google OAuth
 */
const handleGoogleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Authorization code not provided'
      });
    }

    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Save tokens to database (in real implementation)
    // Here just log for demo
    logger.info(`User ${state} successfully authorized Google Calendar`);

    res.json({
      success: true,
      message: 'Google Calendar connected successfully! You can now sync appointments.',
      data: {
        hasAccess: true
      }
    });
  } catch (err) {
    logger.error(`Error handling Google callback: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Google Calendar connection error'
    });
  }
};

module.exports = {
  createAppointment,
  getPatientAppointments,
  getAppointmentDetail,
  cancelAppointment,
  confirmAppointment,
  deleteAppointmentController,
  getGoogleAuthUrl,
  handleGoogleCallback
};