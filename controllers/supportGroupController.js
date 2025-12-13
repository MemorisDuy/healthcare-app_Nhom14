const SupportGroup = require('../models/supportGroup');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = 'public/uploads/groups';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'group-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only image files allowed (JPG, PNG, GIF)'));
        }
    }
});

// Get all support groups
const getAllGroups = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const category = req.query.category;
        const isPublic = req.query.public !== 'false';

        const groups = await SupportGroup.getAll(page, limit, category, isPublic);

        res.json({
            success: true,
            data: groups,
            pagination: {
                page,
                limit,
                total: groups.length
            }
        });

    } catch (error) {
        console.error('Error getting support groups:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading support groups list'
        });
    }
};

// Get support group by ID
const getGroupById = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.user_id;

        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        // Check if user is member
        const isMember = await SupportGroup.isMember(groupId, userId);

        res.json({
            success: true,
            data: {
                ...group,
                is_member: isMember
            }
        });

    } catch (error) {
        console.error('Error getting support group:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading support group information'
        });
    }
};

// Create new support group
const createGroup = async (req, res) => {
    try {
        const { name, description, category, isPublic } = req.body;
        const userId = req.user.user_id;

        if (!name || !description || !category) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all information'
            });
        }

        const groupData = {
            name: name.trim(),
            description: description.trim(),
            category: category.trim(),
            isPublic: isPublic === 'true' || isPublic === true,
            createdBy: userId
        };

        const newGroup = await SupportGroup.create(groupData);

        // Auto-join creator as admin
        await SupportGroup.joinGroup(newGroup.group_id, userId);

        res.status(201).json({
            success: true,
            data: newGroup,
            message: 'Support group created successfully'
        });

    } catch (error) {
        console.error('Error creating support group:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating support group'
        });
    }
};

// Update support group
const updateGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { name, description, category, isPublic } = req.body;
        const userId = req.user.user_id;

        // Check if group exists
        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        // Check if user is creator or admin
        if (group.created_by !== userId && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to edit this group'
            });
        }

        const updateData = {
            name: name.trim(),
            description: description.trim(),
            category: category.trim(),
            isPublic: isPublic === 'true' || isPublic === true
        };

        const updatedGroup = await SupportGroup.update(groupId, updateData);

        res.json({
            success: true,
            data: updatedGroup,
            message: 'Support group updated successfully'
        });

    } catch (error) {
        console.error('Error updating support group:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating support group'
        });
    }
};

// Delete support group
const deleteGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.user_id;

        // Check if group exists
        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        // Check if user is creator or admin
        if (group.created_by !== userId && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to delete this group'
            });
        }

        await SupportGroup.delete(groupId);

        res.json({
            success: true,
            message: 'Support group deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting support group:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting support group'
        });
    }
};

// Join support group
const joinGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.user_id;

        // Check if group exists
        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        // Check if already a member
        const isMember = await SupportGroup.isMember(groupId, userId);
        if (isMember) {
            return res.status(400).json({
                success: false,
                message: 'You already joined this group'
            });
        }

        await SupportGroup.joinGroup(groupId, userId);

        res.json({
            success: true,
            message: 'Joined group successfully'
        });

    } catch (error) {
        console.error('Error joining support group:', error);
        res.status(500).json({
            success: false,
            message: 'Error joining group'
        });
    }
};

// Leave support group
const leaveGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.user_id;

        // Check if group exists
        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        // Check if user is creator
        if (group.created_by === userId) {
            return res.status(400).json({
                success: false,
                message: 'Group creator cannot leave the group'
            });
        }

        const success = await SupportGroup.leaveGroup(groupId, userId);
        if (!success) {
            return res.status(400).json({
                success: false,
                message: 'You have not joined this group'
            });
        }

        res.json({
            success: true,
            message: 'Left group successfully'
        });

    } catch (error) {
        console.error('Error leaving support group:', error);
        res.status(500).json({
            success: false,
            message: 'Error leaving group'
        });
    }
};

// Get group members
const getGroupMembers = async (req, res) => {
    try {
        const { groupId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        // Check if group exists
        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        const members = await SupportGroup.getMembers(groupId, page, limit);

        res.json({
            success: true,
            data: members,
            pagination: {
                page,
                limit,
                total: members.length
            }
        });

    } catch (error) {
        console.error('Error getting group members:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading members list'
        });
    }
};

// Get group posts
const getGroupPosts = async (req, res) => {
    try {
        const { groupId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        // Check if group exists
        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        const posts = await SupportGroup.getPosts(groupId, page, limit);

        res.json({
            success: true,
            data: posts,
            pagination: {
                page,
                limit,
                total: posts.length
            }
        });

    } catch (error) {
        console.error('Error getting group posts:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading group posts'
        });
    }
};

// Create group post
const createGroupPost = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { title, content } = req.body;
        const userId = req.user.user_id;

        if (!title || !content) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all information'
            });
        }

        // Check if group exists
        const group = await SupportGroup.getById(groupId);
        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Support group not found'
            });
        }

        // Check if user is member
        const isMember = await SupportGroup.isMember(groupId, userId);
        if (!isMember) {
            return res.status(403).json({
                success: false,
                message: 'You need to join the group to post'
            });
        }

        // Handle image upload
        let imageUrl = null;
        if (req.file) {
            imageUrl = `/uploads/groups/${req.file.filename}`;
        }

        const postData = {
            title: title.trim(),
            content: content.trim(),
            imageUrl: imageUrl
        };

        const postId = await SupportGroup.createPost(groupId, userId, postData);

        res.status(201).json({
            success: true,
            data: { post_id: postId },
            message: 'Post created successfully'
        });

    } catch (error) {
        console.error('Error creating group post:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating post'
        });
    }
};

// Search support groups
const searchGroups = async (req, res) => {
    try {
        const { q } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        if (!q) {
            return res.status(400).json({
                success: false,
                message: 'Please enter search keyword'
            });
        }

        const groups = await SupportGroup.search(q, page, limit);

        res.json({
            success: true,
            data: groups,
            pagination: {
                page,
                limit,
                total: groups.length
            }
        });

    } catch (error) {
        console.error('Error searching support groups:', error);
        res.status(500).json({
            success: false,
            message: 'Error searching support groups'
        });
    }
};

// Get user's groups
const getUserGroups = async (req, res) => {
    try {
        const userId = req.user.user_id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        const groups = await SupportGroup.getUserGroups(userId, page, limit);

        res.json({
            success: true,
            data: groups,
            pagination: {
                page,
                limit,
                total: groups.length
            }
        });

    } catch (error) {
        console.error('Error getting user groups:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading your groups'
        });
    }
};

// Get group statistics
const getGroupStats = async (req, res) => {
    try {
        const [stats, categories] = await Promise.all([
            SupportGroup.getStats(),
            SupportGroup.getPopularCategories()
        ]);

        res.json({
            success: true,
            data: {
                stats,
                categories
            }
        });

    } catch (error) {
        console.error('Error getting group stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading group statistics'
        });
    }
};

module.exports = {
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
    getGroupStats,
    upload
};
