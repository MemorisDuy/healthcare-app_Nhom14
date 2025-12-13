/**
 * MESSAGE ROUTES
 * Routes xử lý các chức năng liên quan đến tin nhắn giữa người dùng
 
 */

const express = require('express');
const router = express.Router();

// Import models
const Message = require('../models/message');

// Import middleware
const { authMiddleware } = require('../middleware/auth');

// Import utilities
const winston = require('winston');

// Logger cho message routes
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/messages.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Tất cả routes cần authentication
router.use(authMiddleware);

/**
 * Gửi tin nhắn
 * POST /api/messages/send
 */
router.post('/send', async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user.user_id || req.user.id;

    // Validate input
    if (!receiverId || !content) {
      return res.status(400).json({
        success: false,
        error: 'receiverId và content là bắt buộc'
      });
    }

    if (content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Nội dung tin nhắn không được để trống'
      });
    }

    // Prevent sending message to yourself
    if (senderId === parseInt(receiverId)) {
      return res.status(400).json({
        success: false,
        error: 'Không thể gửi tin nhắn cho chính mình'
      });
    }

    // Create message
    const message = await Message.create({
      senderId: senderId,
      receiverId: parseInt(receiverId),
      content: content.trim()
    });

    logger.info(`User ${senderId} gửi tin nhắn cho user ${receiverId}`);

    res.json({
      success: true,
      message: 'Tin nhắn đã được gửi',
      data: message
    });
  } catch (err) {
    logger.error(`Lỗi gửi tin nhắn: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi gửi tin nhắn'
    });
  }
});

/**
 * Lấy cuộc trò chuyện giữa hai user
 * GET /api/messages/conversation/:receiverId
 */
router.get('/conversation/:receiverId', async (req, res) => {
  try {
    const { receiverId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const currentUserId = req.user.user_id || req.user.id;

    // Validate input
    if (!receiverId) {
      return res.status(400).json({
        success: false,
        error: 'receiverId là bắt buộc'
      });
    }

    // Get conversation
    const messages = await Message.getConversation(
      currentUserId,
      parseInt(receiverId),
      parseInt(page),
      parseInt(limit)
    );

    logger.info(`User ${currentUserId} lấy cuộc trò chuyện với user ${receiverId}`);

    res.json({
      success: true,
      data: messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: messages.length
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy cuộc trò chuyện: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy tin nhắn'
    });
  }
});

/**
 * Lấy danh sách các cuộc trò chuyện của user
 * GET /api/messages/conversations
 */
router.get('/conversations', async (req, res) => {
  try {
    const currentUserId = req.user.user_id || req.user.id;

    // Get user conversations
    const conversations = await Message.getUserConversations(currentUserId);

    logger.info(`User ${currentUserId} lấy danh sách cuộc trò chuyện`);

    res.json({
      success: true,
      data: conversations
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách cuộc trò chuyện: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy danh sách cuộc trò chuyện'
    });
  }
});

/**
 * Lấy tin nhắn chưa đọc
 * GET /api/messages/unread
 */
router.get('/unread', async (req, res) => {
  try {
    const currentUserId = req.user.user_id || req.user.id;

    // Get unread messages
    const unreadMessages = await Message.getUnreadMessages(currentUserId);

    logger.info(`User ${currentUserId} lấy danh sách tin nhắn chưa đọc`);

    res.json({
      success: true,
      data: unreadMessages,
      unread_count: unreadMessages.length
    });
  } catch (err) {
    logger.error(`Lỗi lấy tin nhắn chưa đọc: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống khi lấy tin nhắn chưa đọc'
    });
  }
});

module.exports = router;
