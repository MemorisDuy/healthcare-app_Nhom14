const express = require('express');
const router = express.Router();
const { 
    postsController, 
    commentsController, 
    messagesController, 
    statsController,
    followersController,
    reportsController,
    upload 
} = require('../controllers/communityController');
const { authMiddleware } = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Posts routes
router.get('/posts/user/my-posts', postsController.getUserPosts); // Get user's own posts - MUST BE FIRST
router.get('/posts', postsController.getAllPosts);
router.get('/posts/pending', postsController.getPendingPosts); // Admin only
router.get('/posts/reported', postsController.getReportedPosts); // Admin only
router.get('/posts/:postId', postsController.getPostById);
router.get('/posts/:postId/reports', postsController.getPostReports); // Admin only
router.post('/posts', upload.single('image'), postsController.createPost);
router.put('/posts/:postId', postsController.updatePost);
router.delete('/posts/:postId', postsController.deletePost);
router.post('/posts/:postId/like', postsController.toggleLike);
router.get('/posts/:postId/reactions', postsController.getPostReactions); // Get post reactions details
router.post('/posts/:postId/report', postsController.reportPost);
router.post('/posts/:postId/approve', postsController.approvePost); // Admin only
router.post('/posts/:postId/reject', postsController.rejectPost); // Admin only

// Comments routes
router.get('/posts/:postId/comments', commentsController.getComments);
router.post('/posts/:postId/comments', commentsController.createComment);
router.put('/comments/:commentId', commentsController.updateComment);
router.delete('/comments/:commentId', commentsController.deleteComment);

// Messages routes
router.get('/messages', messagesController.getMessages);
router.get('/messages/:userId', messagesController.getConversation);
router.get('/conversations/:userId', messagesController.getConversation);
router.post('/messages', messagesController.sendMessage);
router.post('/messages/mark-read', messagesController.markAsRead);
router.post('/messages/:userId/mark-read', messagesController.markConversationAsRead); // Mark conversation as read

// Followers routes
router.post('/users/:userId/follow', followersController.followUser);
router.post('/users/:userId/unfollow', followersController.unfollowUser);
router.post('/follow/:userId', followersController.followUser);
router.post('/unfollow/:userId', followersController.unfollowUser);
router.get('/users/followers', followersController.getCurrentUserFollowers);
router.get('/users/chat', followersController.getAllUsersForChat); // Get all users for chat
router.get('/messages/unread-count', followersController.getUnreadCount); // Get unread messages count
router.get('/users/:userId/followers', followersController.getFollowers);
router.get('/users/:userId/following', followersController.getFollowing);
router.get('/users/:userId/is-following', followersController.isFollowing);

// Reports routes (Admin only)
router.get('/reports', reportsController.getAllReports);
router.get('/reports/pending', reportsController.getPendingReports);
router.get('/reports/:reportId', reportsController.getReportDetails);
router.post('/reports/:reportId/review', reportsController.reviewReport);
router.post('/reports/:reportId/resolve', reportsController.resolveReport);

// Community stats routes
router.get('/stats', statsController.getStats);
router.get('/online-users', statsController.getOnlineUsers);

module.exports = router;
