const Post = require('../models/post');
const Comment = require('../models/comment');
const Message = require('../models/message');
const User = require('../models/user');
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
            cb(new Error('Chỉ cho phép upload file ảnh (JPG, PNG, GIF)'));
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
                message: 'Lỗi tải bài đăng'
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
                    message: 'Không tìm thấy bài đăng'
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
                message: 'Lỗi tải bài đăng'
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
                    message: 'Tiêu đề và nội dung không được để trống'
                });
            }

            // Handle image upload
            let imageUrl = null;
            if (req.file) {
                imageUrl = `/uploads/posts/${req.file.filename}`;
            }

            const postData = {
                user_id: userId,
                title: title.trim(),
                content: content.trim(),
                image_url: imageUrl
            };

            const newPost = await Post.create(postData);

            // Process tags if provided
            if (tags) {
                // This would be implemented with tag processing
                console.log('Tags to process:', tags);
            }

            res.status(201).json({
                success: true,
                data: newPost,
                message: 'Đăng bài thành công'
            });
        } catch (error) {
            console.error('Error creating post:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi đăng bài'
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
                    message: 'Không tìm thấy bài đăng'
                });
            }

            if (post.user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Bạn không có quyền chỉnh sửa bài đăng này'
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
                message: 'Cập nhật bài đăng thành công'
            });
        } catch (error) {
            console.error('Error updating post:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi cập nhật bài đăng'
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
                    message: 'Không tìm thấy bài đăng'
                });
            }

            if (post.user_id !== userId && req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Bạn không có quyền xóa bài đăng này'
                });
            }

            await Post.delete(postId);

            res.json({
                success: true,
                message: 'Xóa bài đăng thành công'
            });
        } catch (error) {
            console.error('Error deleting post:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi xóa bài đăng'
            });
        }
    },

    // Toggle like on post
    async toggleLike(req, res) {
        try {
            const { postId } = req.params;
            const userId = req.user.user_id;

            const result = await Post.toggleLike(postId, userId);

            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            console.error('Error toggling like:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi thao tác like'
            });
        }
    },

    // Report post
    async reportPost(req, res) {
        try {
            const { postId } = req.params;
            const { reason } = req.body;
            const userId = req.user.user_id;

            if (!reason) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp lý do báo cáo'
                });
            }

            await Post.report(postId, userId, reason);

            res.json({
                success: true,
                message: 'Báo cáo đã được gửi'
            });
        } catch (error) {
            console.error('Error reporting post:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi gửi báo cáo'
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
                    message: 'Nội dung bình luận không được để trống'
                });
            }

            const commentData = {
                post_id: postId,
                user_id: userId,
                content: content.trim()
            };

            const newComment = await Comment.create(commentData);

            res.status(201).json({
                success: true,
                data: newComment,
                message: 'Bình luận thành công'
            });
        } catch (error) {
            console.error('Error creating comment:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi bình luận'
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
                    message: 'Bạn không có quyền chỉnh sửa bình luận này'
                });
            }

            const updatedComment = await Comment.update(commentId, content.trim());

            res.json({
                success: true,
                data: updatedComment,
                message: 'Cập nhật bình luận thành công'
            });
        } catch (error) {
            console.error('Error updating comment:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi cập nhật bình luận'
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
                    message: 'Bạn không có quyền xóa bình luận này'
                });
            }

            await Comment.delete(commentId);

            res.json({
                success: true,
                message: 'Xóa bình luận thành công'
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
            const { type } = req.query; // 'public' or 'private'

            let messages;
            if (type === 'public') {
                messages = await Message.getPublicMessages();
            } else {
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
                message: 'Lỗi tải tin nhắn'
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
                message: 'Lỗi tải cuộc trò chuyện'
            });
        }
    },

    // Send message
    async sendMessage(req, res) {
        try {
            const { content, receiver_id } = req.body;
            const senderId = req.user.user_id;

            if (!content || content.trim().length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Nội dung tin nhắn không được để trống'
                });
            }

            const messageData = {
                sender_id: senderId,
                receiver_id: receiver_id || null, // null for public messages
                content: content.trim()
            };

            const newMessage = await Message.create(messageData);

            res.status(201).json({
                success: true,
                data: newMessage,
                message: 'Gửi tin nhắn thành công'
            });
        } catch (error) {
            console.error('Error sending message:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi gửi tin nhắn'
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
                    message: 'Danh sách tin nhắn không hợp lệ'
                });
            }

            const updatedCount = await Message.markAsRead(messageIds, userId);

            res.json({
                success: true,
                data: { updated_count: updatedCount },
                message: 'Đã đánh dấu tin nhắn đã đọc'
            });
        } catch (error) {
            console.error('Error marking messages as read:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi đánh dấu tin nhắn'
            });
        }
    }
};

// Community Stats Controller
const statsController = {
    // Get community statistics
    async getStats(req, res) {
        try {
            const [postStats, commentStats, messageStats] = await Promise.all([
                Post.getStats(),
                Comment.getStats(),
                Message.getStats()
            ]);

            res.json({
                success: true,
                data: {
                    posts: postStats,
                    comments: commentStats,
                    messages: messageStats
                }
            });
        } catch (error) {
            console.error('Error getting community stats:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi tải thống kê cộng đồng'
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
                message: 'Lỗi tải danh sách người dùng online'
            });
        }
    }
};

module.exports = {
    postsController,
    commentsController,
    messagesController,
    statsController,
    upload
};
