const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { 
    getUsers, 
    getUserById, 
    banUser, 
    unbanUser, 
    verifyDoctor,
    getStats,
    getDetailedStats,
    getActivityStats,
    getAppointments,
    getDiseases,
    getPendingPosts,
    approvePost,
    rejectPost,
    deletePost,
    getReports,
    resolveReport,
    rejectReport,
    exportUsersReport,
    exportAppointmentsReport,
    exportPredictionsReport
} = require('../controllers/adminController');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Check if user is admin
router.use((req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Chỉ quản trị viên mới có quyền truy cập'
        });
    }
    next();
});

// User management routes
router.get('/users', getUsers);
router.get('/users/:userId', getUserById);
router.post('/users/:userId/ban', banUser);
router.post('/users/:userId/unban', unbanUser);
router.post('/users/:userId/verify', verifyDoctor);

// Stats routes
router.get('/stats', getStats);
router.get('/stats/detailed', getDetailedStats);
router.get('/activity', getActivityStats);

// Appointment management routes
router.get('/appointments', getAppointments);

// Disease management routes
router.get('/diseases', getDiseases);

// Community/Posts management routes
router.get('/posts/pending', getPendingPosts);
router.post('/posts/:postId/approve', approvePost);
router.post('/posts/:postId/reject', rejectPost);
router.delete('/posts/:postId', deletePost);

// Reports routes
router.get('/reports', getReports);
router.post('/reports/:reportId/resolve', resolveReport);
router.post('/reports/:reportId/reject', rejectReport);

// Export reports routes
router.get('/reports/users', exportUsersReport);
router.get('/reports/appointments', exportAppointmentsReport);
router.get('/reports/predictions', exportPredictionsReport);

module.exports = router;