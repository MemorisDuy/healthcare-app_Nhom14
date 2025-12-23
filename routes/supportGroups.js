const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { 
    getAllGroups,
    getGroupById,
    createGroup,
    updateGroup,
    deleteGroup,
    joinGroup,
    leaveGroup,
    getGroupMembers,
    getGroupPosts,
    createGroupPost,
    searchGroups,
    getUserGroups,
    getGroupStats
} = require('../controllers/supportGroupController');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Public routes
router.get('/', getAllGroups);
router.get('/search', searchGroups);
router.get('/categories', getGroupStats);
router.get('/:groupId', getGroupById);
router.get('/:groupId/members', getGroupMembers);
router.get('/:groupId/posts', getGroupPosts);

// User routes
router.get('/user/my-groups', getUserGroups);
router.post('/', createGroup);
router.put('/:groupId', updateGroup);
router.delete('/:groupId', deleteGroup);
router.post('/:groupId/join', joinGroup);
router.post('/:groupId/leave', leaveGroup);
router.post('/:groupId/posts', createGroupPost);

module.exports = router;
