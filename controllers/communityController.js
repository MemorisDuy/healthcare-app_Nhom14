const Post = require('../models/post');
const Comment = require('../models/comment');
const Message = require('../models/message');
// const User = require('../models/user');
const Follower = require('../models/follower');
const Report = require('../models/report');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = 'public/uploads/posts';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'post-' + uniqueSuffix + path.extname(file.originalname));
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

// Posts Controller
const postsController = {
    // Get all posts
    async getAllPosts(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const filter = req.query.filter || 'recent';
            const search = req.query.search;

            let posts;
            if (search) {
                posts = await Post.search(search, page, limit);
            } else {
                posts = await Post.getAll(page, limit, filter);
            }

            // Add like status for current user
            if (req.user) {
                for (let post of posts) {
                    post.is_liked = await Post.isLikedByUser(post.post_id, req.user.user_id);
                }
            }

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
            console.error('Error getting posts:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading posts'
            });
        }
    },

    // Get user's own posts (or any user's posts if userId provided)
    async getUserPosts(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const userId = req.query.userId ? parseInt(req.query.userId) : req.user.user_id;
            
            console.log('getUserPosts called');
            console.log('   Target userId:', userId);
            console.log('   Current user:', req.user.user_id);
            
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Please login'
                });
            }

            // Get posts for the specified user
            const posts = await Post.getUserPosts(userId, page, limit);

            res.json({
                success: true,
                data: {
                    posts: posts,
                    userId: userId
                },
                pagination: {
                    page,
                    limit,
                    total: posts.length
                }
            });
        } catch (error) {
            console.error('Error getting user posts:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading posts',
                error: error.message
            });
        }
    },

    // Get post by ID
    async getPostById(req, res) {
        try {
            const { postId } = req.params;
            const post = await Post.getById(postId);

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Post not found'
                });
            }

            // Add like status for current user
            if (req.user) {
                post.is_liked = await Post.isLikedByUser(post.post_id, req.user.user_id);
            }

            res.json({
                success: true,
                data: post
            });
        } catch (error) {
            console.error('Error getting post:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading posts'
            });
        }
    },

    // Create new post
    async createPost(req, res) {
        try {
            const { title, content, tags } = req.body;
            const userId = req.user.user_id;

            if (!title || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'Title and content cannot be empty'
                });
            }

            // Handle image upload
            let imageUrl = null;
            if (req.file) {
                imageUrl = `/uploads/posts/${req.file.filename}`;
            }

            const postData = {
                userId: userId,
                title: title.trim(),
                content: content.trim(),
                imageUrl: imageUrl,
                tags: tags ? tags.trim() : ''
            };

            const newPost = await Post.create(postData);

            res.status(201).json({
                success: true,
                data: newPost,
                message: 'Post created successfully! Your post will be displayed after approval.'
            });
        } catch (error) {
            console.error('Error creating post:', error);
            res.status(500).json({
                success: false,
                message: 'Error creating post'
            });
        }
    },

    // Update post
    async updatePost(req, res) {
        try {
            const { postId } = req.params;
            const { title, content } = req.body;
            const userId = req.user.user_id;

            // Check if post exists and user owns it
            const post = await Post.getById(postId);
            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Post not found'
                });
            }

            if (post.user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to edit this post'
                });
            }

            const updateData = {
                title: title.trim(),
                content: content.trim()
            };

            const updatedPost = await Post.update(postId, updateData);

            res.json({
                success: true,
                data: updatedPost,
                message: 'Post updated successfully'
            });
        } catch (error) {
            console.error('Error updating post:', error);
            res.status(500).json({
                success: false,
                message: 'Error updating post'
            });
        }
    },

    // Delete post
    async deletePost(req, res) {
        try {
            const { postId } = req.params;
            const userId = req.user.user_id;

            // Check if post exists and user owns it
            const post = await Post.getById(postId);
            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Post not found'
                });
            }

            if (post.user_id !== userId && req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to delete this post'
                });
            }

            await Post.delete(postId);

            res.json({
                success: true,
                message: 'Post deleted successfully'
            });
        } catch (error) {
            console.error('Error deleting post:', error);
            res.status(500).json({
                success: false,
                message: 'Error deleting post'
            });
        }
    },

    // Toggle like on post
    async toggleLike(req, res) {
        try {
            const { postId } = req.params;
            const { reactionType = 'like' } = req.body; // Get reaction type from body
            const userId = req.user.user_id;

            console.log(`Toggling reaction: ${reactionType} for post ${postId} by user ${userId}`);

            const result = await Post.toggleReaction(postId, userId, reactionType);
            
            console.log('Raw toggle reaction result from model:', JSON.stringify(result, null, 2));
            console.log('   result.reaction:', result.reaction);
            console.log('   result.reactions_count:', result.reactions_count);
            console.log('   result.reactions:', result.reactions);

            // Return full reaction data including reaction type
            const responseData = {
                success: true,
                data: {
                    ...result,
                    is_liked: result.reaction === 'like',
                    liked: result.reaction !== null,
                    likes_count: result.reactions_count || 0,
                    reactions_count: result.reactions_count || 0,
                    reaction_type: result.reaction || null,
                    reaction: result.reaction || null,  // Add this for compatibility
                    reactions: result.reactions || {}  // Include breakdown
                }
            };
            
            console.log('Sending response:', JSON.stringify(responseData, null, 2));
            
            res.json(responseData);
        } catch (error) {
            console.error('Error toggling reaction:', error);
            res.status(500).json({
                success: false,
                message: 'Error toggling reaction'
            });
        }
    },

    // Report post
    async reportPost(req, res) {
        try {
            const { postId } = req.params;
            const { reason, description } = req.body;
            const userId = req.user.user_id;

            if (!reason) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide reason for report'
                });
            }

            const reportId = await Post.report(postId, userId, reason, description);

            res.json({
                success: true,
                data: { report_id: reportId },
                message: 'Report sent successfully'
            });
        } catch (error) {
            console.error('Error reporting post:', error);
            res.status(500).json({
                success: false,
                message: 'Error sending report'
            });
        }
    },

    // Get pending posts for admin (ADMIN ONLY)
    async getPendingPosts(req, res) {
        try {
            // Check if user is admin
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can view pending posts'
                });
            }

            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const posts = await Post.getPending(page, limit);

            res.json({
                success: true,
                data: posts
            });
        } catch (error) {
            console.error('Error getting pending posts:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading pending posts'
            });
        }
    },

    // Approve post (ADMIN ONLY)
    async approvePost(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can approve posts'
                });
            }

            const { postId } = req.params;
            const post = await Post.approve(postId, req.user.user_id);

            if (!post) {
                return res.status(404).json({
                    success: false,
                    message: 'Post not found or already approved'
                });
            }

            res.json({
                success: true,
                data: post,
                message: 'Post approved successfully'
            });
        } catch (error) {
            console.error('Error approving post:', error);
            res.status(500).json({
                success: false,
                message: 'Error approving post'
            });
        }
    },

    // Reject post (ADMIN ONLY)
    async rejectPost(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can reject posts'
                });
            }

            const { postId } = req.params;
            const { reason } = req.body;

            if (!reason) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide rejection reason'
                });
            }

            const success = await Post.reject(postId, reason);

            if (!success) {
                return res.status(404).json({
                    success: false,
                    message: 'Post not found or not pending'
                });
            }

            res.json({
                success: true,
                message: 'Post rejected successfully'
            });
        } catch (error) {
            console.error('Error rejecting post:', error);
            res.status(500).json({
                success: false,
                message: 'Error rejecting post'
            });
        }
    },

    // Get reported posts (ADMIN ONLY)
    async getReportedPosts(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can view reports'
                });
            }

            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const posts = await Post.getReported(page, limit);

            res.json({
                success: true,
                data: posts
            });
        } catch (error) {
            console.error('Error getting reported posts:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading reported posts'
            });
        }
    },

    // Get post reports (ADMIN ONLY)
    async getPostReports(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can view reports'
                });
            }

            const { postId } = req.params;
            const reports = await Post.getReports(postId);

            res.json({
                success: true,
                data: reports
            });
        } catch (error) {
            console.error('Error getting post reports:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading reports'
            });
        }
    },

    // Get post reactions details
    async getPostReactions(req, res) {
        try {
            const { postId } = req.params;
            const db = require('../config/database');
            
            const query = `
                SELECT 
                    pl.reaction_type,
                    pl.created_at,
                    u.user_id,
                    u.name as user_name,
                    u.username,
                    u.role as user_role
                FROM post_likes pl
                LEFT JOIN users u ON pl.user_id = u.user_id
                WHERE pl.post_id = ?
                ORDER BY pl.created_at DESC
            `;

            const [reactions] = await db.execute(query, [postId]);

            res.json({
                success: true,
                data: reactions
            });
        } catch (error) {
            console.error('Error getting post reactions:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading reaction details'
            });
        }
    }
};

// Comments Controller
const commentsController = {
    // Get comments for a post
    async getComments(req, res) {
        try {
            const { postId } = req.params;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const comments = await Comment.getByPostId(postId, page, limit);

            res.json({
                success: true,
                data: comments
            });
        } catch (error) {
            console.error('Error getting comments:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi tải bình luận'
            });
        }
    },

    // Create new comment
    async createComment(req, res) {
        try {
            const { postId } = req.params;
            const { content } = req.body;
            const userId = req.user.user_id;

            if (!content || content.trim().length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Comment content cannot be empty'
                });
            }

            const commentData = {
                postId: postId,
                userId: userId,
                content: content.trim()
            };

            const newComment = await Comment.create(commentData);

            res.status(201).json({
                success: true,
                data: newComment,
                message: 'Comment created successfully'
            });
        } catch (error) {
            console.error('Error creating comment:', error);
            res.status(500).json({
                success: false,
                message: 'Error creating comment'
            });
        }
    },

    // Update comment
    async updateComment(req, res) {
        try {
            const { commentId } = req.params;
            const { content } = req.body;
            const userId = req.user.user_id;

            // Check if comment exists and user owns it
            const isOwner = await Comment.isOwner(commentId, userId);
            if (!isOwner) {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to edit this comment'
                });
            }

            const updatedComment = await Comment.update(commentId, content.trim());

            res.json({
                success: true,
                data: updatedComment,
                message: 'Comment updated successfully'
            });
        } catch (error) {
            console.error('Error updating comment:', error);
            res.status(500).json({
                success: false,
                message: 'Error updating comment'
            });
        }
    },

    // Delete comment
    async deleteComment(req, res) {
        try {
            const { commentId } = req.params;
            const userId = req.user.user_id;

            // Check if comment exists and user owns it
            const isOwner = await Comment.isOwner(commentId, userId);
            if (!isOwner && req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to delete this comment'
                });
            }

            await Comment.delete(commentId);

            res.json({
                success: true,
                message: 'Comment deleted successfully'
            });
        } catch (error) {
            console.error('Error deleting comment:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi xóa bình luận'
            });
        }
    }
};

// Messages Controller
const messagesController = {
    // Get messages (public or private)
    async getMessages(req, res) {
        try {
            const userId = req.user.user_id;
            const isPublic = req.query.public === 'true' || req.query.type === 'public';

            let messages;
            if (isPublic) {
                console.log('Getting public messages');
                messages = await Message.getPublicMessages();
            } else {
                console.log('Getting private messages for user:', userId);
                messages = await Message.getRecentMessages(userId, 50);
            }

            res.json({
                success: true,
                data: messages
            });
        } catch (error) {
            console.error('Error getting messages:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading messages'
            });
        }
    },

    // Get conversation between two users
    async getConversation(req, res) {
        try {
            const { userId } = req.params;
            const currentUserId = req.user.user_id;

            const messages = await Message.getConversation(currentUserId, userId);

            res.json({
                success: true,
                data: messages
            });
        } catch (error) {
            console.error('Error getting conversation:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading conversation'
            });
        }
    },

    // Send message
    async sendMessage(req, res) {
        try {
            const { content, receiverId } = req.body;
            const senderId = req.user.user_id;

            if (!content || content.trim().length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Message content cannot be empty'
                });
            }

            const messageData = {
                senderId: senderId,
                receiverId: receiverId || null, // null for public messages
                content: content.trim()
            };

            const newMessage = await Message.create(messageData);

            res.status(201).json({
                success: true,
                data: newMessage,
                message: 'Message sent successfully'
            });
        } catch (error) {
            console.error('Error sending message:', error);
            res.status(500).json({
                success: false,
                message: 'Error sending message'
            });
        }
    },

    // Mark conversation as read
    async markConversationAsRead(req, res) {
        try {
            const { userId } = req.params;
            const currentUserId = req.user.user_id;

            const updatedCount = await Message.markConversationAsRead(currentUserId, userId);

            res.json({
                success: true,
                data: { updated_count: updatedCount },
                message: 'Conversation marked as read'
            });
        } catch (error) {
            console.error('Error marking conversation as read:', error);
            res.status(500).json({
                success: false,
                message: 'Error marking conversation as read'
            });
        }
    },

    // Mark messages as read
    async markAsRead(req, res) {
        try {
            const { messageIds } = req.body;
            const userId = req.user.user_id;

            if (!Array.isArray(messageIds)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid message list'
                });
            }

            const updatedCount = await Message.markAsRead(messageIds, userId);

            res.json({
                success: true,
                data: { updated_count: updatedCount },
                message: 'Messages marked as read'
            });
        } catch (error) {
            console.error('Error marking messages as read:', error);
            res.status(500).json({
                success: false,
                message: 'Error marking messages as read'
            });
        }
    }
};

// Community Stats Controller
const statsController = {
    // Get community statistics
    async getStats(req, res) {
        try {
            const [postStats, reportStats] = await Promise.all([
                Post.getStats(),
                Report.getStats()
            ]);

            res.json({
                success: true,
                data: {
                    posts: postStats,
                    reports: reportStats
                }
            });
        } catch (error) {
            console.error('Error getting community stats:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading community statistics'
            });
        }
    },

    // Get online users
    async getOnlineUsers(req, res) {
        try {
            const onlineUsers = await Message.getOnlineUsers();

            res.json({
                success: true,
                data: onlineUsers
            });
        } catch (error) {
            console.error('Error getting online users:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading online users list'
            });
        }
    }
};

// Followers Controller
const followersController = {
    // Follow a user
    async followUser(req, res) {
        try {
            const { userId } = req.params;
            const followerId = req.user.user_id;

            // Check if trying to follow self
            if (followerId === parseInt(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot follow yourself'
                });
            }

            await Follower.follow(followerId, userId);

            res.json({
                success: true,
                message: 'Followed successfully'
            });
        } catch (error) {
            console.error('Error following user:', error);
            res.status(500).json({
                success: false,
                message: 'Error following user'
            });
        }
    },

    // Unfollow a user
    async unfollowUser(req, res) {
        try {
            const { userId } = req.params;
            const followerId = req.user.user_id;

            const success = await Follower.unfollow(followerId, userId);

            if (!success) {
                return res.status(404).json({
                    success: false,
                    message: 'Not following this user'
                });
            }

            res.json({
                success: true,
                message: 'Unfollowed successfully'
            });
        } catch (error) {
            console.error('Error unfollowing user:', error);
            res.status(500).json({
                success: false,
                message: 'Error unfollowing user'
            });
        }
    },

    // Get user's followers
    async getFollowers(req, res) {
        try {
            const { userId } = req.params;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const followers = await Follower.getFollowers(userId, page, limit);

            res.json({
                success: true,
                data: followers
            });
        } catch (error) {
            console.error('Error getting followers:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading followers list'
            });
        }
    },

    // Get user's following
    async getFollowing(req, res) {
        try {
            const { userId } = req.params;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const following = await Follower.getFollowing(userId, page, limit);

            res.json({
                success: true,
                data: following
            });
        } catch (error) {
            console.error('Error getting following:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading following list'
            });
        }
    },

    // Check if user follows another user
    async isFollowing(req, res) {
        try {
            const { userId } = req.params;
            const followerId = req.user.user_id;

            const isFollowing = await Follower.isFollowing(followerId, userId);

            res.json({
                success: true,
                data: { is_following: isFollowing }
            });
        } catch (error) {
            console.error('Error checking follow status:', error);
            res.status(500).json({
                success: false,
                message: 'Error checking follow status'
            });
        }
    },

    // Get current user's followers
    async getCurrentUserFollowers(req, res) {
        try {
            const userId = req.user.user_id;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const followers = await Follower.getFollowers(userId, page, limit);

            res.json({
                success: true,
                data: followers
            });
        } catch (error) {
            console.error('Error getting current user followers:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading followers list'
            });
        }
    },

    // Get unread messages count
    async getUnreadCount(req, res) {
        try {
            const userId = req.user.user_id;
            const unreadMessages = await Message.getUnreadMessages(userId);
            
            // Group by sender to get count per conversation
            const unreadBySender = {};
            unreadMessages.forEach(msg => {
                const senderId = msg.sender_id;
                if (!unreadBySender[senderId]) {
                    unreadBySender[senderId] = {
                        sender_id: senderId,
                        sender_name: msg.sender_name || 'Unknown',
                        count: 0
                    };
                }
                unreadBySender[senderId].count++;
            });
            
            res.json({
                success: true,
                data: {
                    total_unread: unreadMessages.length,
                    unread_by_sender: Object.values(unreadBySender)
                }
            });
        } catch (error) {
            console.error('Error getting unread count:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading unread messages count'
            });
        }
    },

    // Get all users for chat (excluding self)
    async getAllUsersForChat(req, res) {
        try {
            const userId = req.user.user_id;
            const db = require('../config/database');
            
            // Get all users except current user, with conversation status and unread count
            const query = `
                SELECT DISTINCT 
                    u.user_id,
                    u.name,
                    u.username,
                    u.email,
                    u.role,
                    CASE 
                        WHEN EXISTS (
                            SELECT 1 FROM messages m 
                            WHERE (m.sender_id = ? AND m.receiverId = u.user_id) 
                               OR (m.sender_id = u.user_id AND m.receiverId = ?)
                        ) THEN 1 
                        ELSE 0 
                    END as has_conversation,
                    COALESCE((
                        SELECT COUNT(*) 
                        FROM messages m 
                        WHERE m.sender_id = u.user_id 
                        AND m.receiverId = ? 
                        AND m.is_read = FALSE
                    ), 0) as unread_count
                FROM users u
                WHERE u.user_id != ?
                ORDER BY unread_count DESC, has_conversation DESC, u.name ASC
                LIMIT 100
            `;

            const [users] = await db.execute(query, [userId, userId, userId, userId]);

            res.json({
                success: true,
                data: users
            });
        } catch (error) {
            console.error('Error getting users for chat:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading users list'
            });
        }
    }
};

// Reports Controller
const reportsController = {
    // Get all pending reports (ADMIN ONLY)
    async getPendingReports(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can view reports'
                });
            }

            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const reports = await Report.getPending(page, limit);

            res.json({
                success: true,
                data: reports
            });
        } catch (error) {
            console.error('Error getting pending reports:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading pending reports'
            });
        }
    },

    // Get report details (ADMIN ONLY)
    async getReportDetails(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can view reports'
                });
            }

            const { reportId } = req.params;
            const report = await Report.getById(reportId);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Report not found'
                });
            }

            res.json({
                success: true,
                data: report
            });
        } catch (error) {
            console.error('Error getting report details:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading report details'
            });
        }
    },

    // Review report (ADMIN ONLY)
    async reviewReport(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can review reports'
                });
            }

            const { reportId } = req.params;
            const { adminNotes } = req.body;

            const success = await Report.review(reportId, adminNotes);

            if (!success) {
                return res.status(404).json({
                    success: false,
                    message: 'Report not found'
                });
            }

            res.json({
                success: true,
                message: 'Notes added to report'
            });
        } catch (error) {
            console.error('Error reviewing report:', error);
            res.status(500).json({
                success: false,
                message: 'Error adding notes to report'
            });
        }
    },

    // Resolve report and delete post (ADMIN ONLY)
    async resolveReport(req, res) {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Only administrators can resolve reports'
                });
            }

            const { reportId } = req.params;
            const { action } = req.body; // 'delete_post' or 'dismiss'

            if (!['delete_post', 'dismiss'].includes(action)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid action'
                });
            }

            const report = await Report.getById(reportId);
            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Report not found'
                });
            }

            // If delete post action
            if (action === 'delete_post') {
                await Post.delete(report.post_id);
            }

            await Report.resolve(reportId);

            res.json({
                success: true,
                message: 'Report resolved successfully'
            });
        } catch (error) {
            console.error('Error resolving report:', error);
            res.status(500).json({
                success: false,
                message: 'Error resolving report'
            });
        }
    },

    // Get all reports (Admin)
    async getAllReports(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const status = req.query.status;

            const reports = await Report.getAll(page, limit, status);

            res.json({
                success: true,
                data: reports
            });
        } catch (error) {
            console.error('Error getting all reports:', error);
            res.status(500).json({
                success: false,
                message: 'Error loading reports list'
            });
        }
    }
};

// Add getAllMessages to messagesController
messagesController.getAllMessages = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const isPublic = req.query.public;

        const messages = await Message.getAll(page, limit, isPublic);

        res.json({
            success: true,
            data: messages
        });
    } catch (error) {
        console.error('Error getting all messages:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading messages list'
        });
    }
};

module.exports = {
    postsController,
    commentsController,
    messagesController,
    statsController,
    followersController,
    reportsController,
    upload
};
