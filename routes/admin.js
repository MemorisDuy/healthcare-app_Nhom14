const express = require('express');
const router = express.Router();

const { 
  getDashboardStats,
  getUsers,
  updateUser,
  deleteUser,
  getPatients,
  getDoctors,
  createDoctor,
  getAppointments,
  getDiseases,
  createDisease,
  exportReport,
  getDetailedStats
} = require('../controllers/adminController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Tất cả routes cần authentication và admin role
router.use(authMiddleware);
router.use(adminMiddleware);

// Dashboard
router.get('/dashboard', getDashboardStats);

// User management
router.get('/users', getUsers);
router.put('/users/:userId', updateUser);
router.delete('/users/:userId', deleteUser);

// Patient management
router.get('/patients', getPatients);

// Doctor management
router.get('/doctors', getDoctors);
router.post('/doctors', createDoctor);

// Appointment management
router.get('/appointments', getAppointments);

// Disease management
router.get('/diseases', getDiseases);
router.post('/diseases', createDisease);

// Reports and statistics
router.get('/export', exportReport);
router.get('/stats/:type', getDetailedStats);

module.exports = router;
