const express = require('express');
const router = express.Router();

const { 
  register, 
  login, 
  refreshToken, 
  logout, 
  getCurrentUser, 
  changePassword, 
  forgotPassword, 
  resetPassword 
} = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');
const { validate, registerSchema, loginSchema } = require('../utils/validation');

// Public routes
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refreshToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected routes
router.use(authMiddleware); // Tất cả routes dưới đây cần authentication

router.post('/logout', logout);
router.get('/me', getCurrentUser);
router.post('/change-password', changePassword);

module.exports = router;