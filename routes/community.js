const express = require('express');
const router = express.Router();
const { 
    postsController, 
    commentsController, 
    messagesController, 
    statsController,
    upload 
} = require('../controllers/communityController');
const { authMiddleware } = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Posts routes
router.get('/posts', postsController.getAllPosts);
router.get('/posts/:postId', postsController.getPostById);
router.post('/posts', upload.single('image'), postsController.createPost);
router.put('/posts/:postId', postsController.updatePost);
router.delete('/posts/:postId', postsController.deletePost);
router.post('/posts/:postId/like', postsController.toggleLike);
router.post('/posts/:postId/report', postsController.reportPost);

// Comments routes
router.get('/posts/:postId/comments', commentsController.getComments);
router.post('/posts/:postId/comments', commentsController.createComment);
router.put('/comments/:commentId', commentsController.updateComment);
router.delete('/comments/:commentId', commentsController.deleteComment);

// Messages routes
router.get('/messages', messagesController.getMessages);
router.get('/conversations/:userId', messagesController.getConversation);
router.post('/messages', messagesController.sendMessage);
router.post('/messages/mark-read', messagesController.markAsRead);

// Community stats routes
router.get('/stats', statsController.getStats);
router.get('/online-users', statsController.getOnlineUsers);

module.exports = router;

