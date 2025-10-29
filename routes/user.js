/**
 * NEW USER ROUTES
 * Routes xử lý các chức năng liên quan đến user/patient
 * Tác giả: Nguyễn Ngọc Duy
 */

const express = require('express');
const router = express.Router();

// Import controllers MỚI
const {
  getProfile,
  updateProfile,
  changePassword,
  getUserStats,
  getActivityHistory,
  searchUserPatients,
  deleteAccount
} = require('../controllers/userController'); // <-- Thay đổi đường dẫn

const { 
  validate,
  updateProfileSchema,
  changePasswordSchema,
  searchSchema
} = require('../utils/validation');

// Import middleware
const { 
  authMiddleware, 
  adminMiddleware,
  resourceAccessMiddleware 
} = require('../middleware/auth');
// (Chúng ta sẽ thêm validation ở Hạng mục C)

// Tất cả routes cần authentication
router.use(authMiddleware);

// Lấy thông tin profile
router.get('/profile', getProfile);

// Cập nhật thông tin profile
router.put('/profile', validate(updateProfileSchema), updateProfile);

// Đổi mật khẩu
router.put('/change-password', validate(changePasswordSchema), changePassword);

// Lấy thống kê cá nhân
router.get('/stats', getUserStats);

// Lấy lịch sử hoạt động
router.get('/activity', getActivityHistory);

// Tìm kiếm bệnh nhân (chỉ admin)
router.get('/search', adminMiddleware, validate(searchSchema, 'query'), searchUserPatients);

// Xóa tài khoản (chỉ admin hoặc chính user đó)
router.delete('/:userId', resourceAccessMiddleware('user'), deleteAccount);

module.exports = router;