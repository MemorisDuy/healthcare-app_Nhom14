const express = require('express');
const router = express.Router();

const { 
  sendChat, 
  getChatHistory, 
  getChatDetail, 
  getChatStatistics, 
  clearChatHistory 
} = require('../controllers/chatController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { validate, chatSchema } = require('../utils/validation');

// Tất cả routes cần authentication
router.use(authMiddleware);

// User routes
router.post('/send', validate(chatSchema), sendChat);
router.get('/history', getChatHistory);
router.get('/:chatId', getChatDetail);
router.delete('/history', clearChatHistory);

// Admin routes
router.get('/admin/statistics', adminMiddleware, getChatStatistics);

module.exports = router;
