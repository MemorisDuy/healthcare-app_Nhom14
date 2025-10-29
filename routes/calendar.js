const express = require('express');
const router = express.Router();

// Import controllers MỚI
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

const { 
  validate,
  createAppointmentSchema,
  rescheduleAppointmentSchema,
  updateStatusSchema,
  availableSlotsSchema
} = require('../utils/validation');

// Tất cả routes cần authentication
router.use(authMiddleware);

// --- Patient Routes ---
router.post('/', patientMiddleware, validate(createAppointmentSchema), createAppointment); // POST /api/calendar
router.get('/', patientMiddleware, getPatientAppointments); // GET /api/calendar
router.get('/history', patientMiddleware, getAppointmentHistory); // GET /api/calendar/history
router.get('/export', patientMiddleware, exportAppointments); // GET /api/calendar/export
router.put('/:appointmentId/cancel', patientMiddleware, cancelAppointment); // PUT /api/calendar/:appointmentId/cancel
router.put('/:appointmentId/reschedule', patientMiddleware, validate(rescheduleAppointmentSchema), rescheduleAppointment); // PUT /api/calendar/:appointmentId/reschedule

// --- Doctor Routes ---
router.get('/doctor/appointments', doctorMiddleware, getDoctorAppointments); // GET /api/calendar/doctor/appointments
router.put('/:appointmentId/confirm', doctorMiddleware, confirmAppointment); // PUT /api/calendar/:appointmentId/confirm
router.put('/:appointmentId/status', doctorMiddleware, validate(updateStatusSchema), updateAppointmentStatus); // PUT /api/calendar/:appointmentId/status

// --- Admin Routes ---
router.delete('/:appointmentId', adminMiddleware, deleteAppointment); // DELETE /api/calendar/:appointmentId

// --- Common Routes (All authenticated users) ---
router.get('/stats', getAppointmentStats); // GET /api/calendar/stats
router.get('/available-slots', validate(availableSlotsSchema, 'query'), getAvailableTimeSlots); // GET /api/calendar/available-slots
router.get('/google/auth-url', getGoogleAuthUrl); // GET /api/calendar/google/auth-url
router.post('/google/sync', syncWithGoogleCalendar); // POST /api/calendar/google/sync
router.get('/:appointmentId', getAppointmentDetail); // GET /api/calendar/:appointmentId

router.get('/google/callback', handleGoogleCallback); 

module.exports = router;