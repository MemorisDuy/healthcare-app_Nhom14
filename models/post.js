const db = require('../config/database');

class Post {
    constructor(data) {
        this.post_id = data.post_id;
        this.user_id = data.user_id;
        this.title = data.title;
        this.content = data.content;
        this.image_url = data.image_url;
        this.tags = data.tags || '';
        this.created_at = data.created_at;
        this.status = data.status || 'pending';
        this.approved_by = data.approved_by;
        this.rejection_reason = data.rejection_reason;
    }

    // Create a new post (status = pending for moderation)
    static async create(postData) {
        const { userId, title, content, imageUrl } = postData;
        
        const query = `
            INSERT INTO posts (user_id, title, content, image_url, created_at, status)
            VALUES (?, ?, ?, ?, NOW(), 'pending')
        `;
        
        try {
            const [result] = await db.execute(query, [userId, title, content, imageUrl]);
            return await Post.getById(result.insertId);
        } catch (error) {
            console.error('Error creating post:', error);
            throw error;
        }
    }

    // Get post by ID with user information and verification status
    static async getById(postId) {
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email, u.role as user_role,
                   FALSE as is_verified,
                   COALESCE((SELECT COUNT(*) FROM comments WHERE post_id = p.post_id), 0) as comments_count,
                   COALESCE((SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id), 0) as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.post_id = ? AND p.status IN ('approved', 'pending')
        `;
        
        try {
            const [rows] = await db.execute(query, [postId]);
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting post by ID:', error);
            throw error;
        }
    }

    // Get all posts with pagination - only approved posts for normal users
    static async getAll(page = 1, limit = 10, filter = 'recent') {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        let orderBy = 'p.created_at DESC';
        
        switch (filter) {
            case 'popular':
                orderBy = 'p.likes_count DESC, p.created_at DESC';
                break;
            case 'oldest':
                orderBy = 'p.created_at ASC';
                break;
            case 'doctor':
                orderBy = 'p.created_at DESC';
                break;
        }

        let whereClause = '1=1';  // Show all posts (pending, approved, rejected)
        
        // Filter only doctor posts if requested
        if (filter === 'doctor') {
            whereClause += ' AND u.role = "doctor"';
        }

        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email, u.role as user_role,
                   FALSE as is_verified,
                   COALESCE((SELECT COUNT(*) FROM comments WHERE post_id = p.post_id), 0) as comments_count,
                   COALESCE((SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id), 0) as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE ${whereClause}
            ORDER BY ${orderBy}
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, []);
            console.log('Post.getAll() - Retrieved', rows.length, 'posts');
            if (rows.length > 0) {
                console.log('First post fields:', Object.keys(rows[0]));
                console.log('First post user_role:', rows[0].user_role);
            }
            return rows;
        } catch (error) {
            console.error('Error getting all posts:', error);
            throw error;
        }
    }

    // Get user's own posts
    static async getUserPosts(userId, page = 1, limit = 10) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        const safeUserId = parseInt(userId) || 0;

        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email, u.role as user_role,
                   FALSE as is_verified,
                   0 as comments_count,
                   0 as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.user_id = ${safeUserId}
            ORDER BY p.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, []);
            return rows;
        } catch (error) {
            console.error('Error getting user posts:', error);
            throw error;
        }
    }

    // Get pending posts for admin moderation
    static async getPending(page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email, u.role as user_role,
                   (SELECT COUNT(*) FROM comments WHERE post_id = p.post_id) as comments_count,
                   (SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id) as likes_count,
                   (SELECT COUNT(*) FROM post_reports WHERE post_id = p.post_id) as report_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.status = 'pending'
            ORDER BY p.report_count DESC, p.created_at ASC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, []);
            return rows;
        } catch (error) {
            console.error('Error getting pending posts:', error);
            throw error;
        }
    }

    // Get reported posts for admin
    static async getReported(page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email, u.role as user_role,
                   (SELECT COUNT(*) FROM post_reports WHERE post_id = p.post_id) as report_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            INNER JOIN post_reports pr ON p.post_id = pr.post_id
            WHERE pr.status = 'pending'
            GROUP BY p.post_id
            ORDER BY report_count DESC, p.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, []);
            return rows;
        } catch (error) {
            console.error('Error getting reported posts:', error);
            throw error;
        }
    }

    // Search posts by title, content or tags
    static async search(searchTerm, page = 1, limit = 10) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email, u.role as user_role,
                   FALSE as is_verified,
                   COALESCE((SELECT COUNT(*) FROM comments WHERE post_id = p.post_id), 0) as comments_count,
                   COALESCE((SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id), 0) as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.status = 'approved'
            AND (p.title LIKE ? OR p.content LIKE ? OR u.name LIKE ?)
            ORDER BY p.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        const searchPattern = `%${searchTerm}%`;
        
        try {
            const [rows] = await db.execute(query, [searchPattern, searchPattern, searchPattern]);
            return rows;
        } catch (error) {
            console.error('Error searching posts:', error);
            throw error;
        }
    }

    // Update post
    static async update(postId, updateData) {
        const { title, content, imageUrl, tags } = updateData;
        
        const query = `
            UPDATE posts 
            SET title = ?, content = ?, image_url = ?, tags = ?
            WHERE post_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [title, content, imageUrl, tags || '', postId]);
            if (result.affectedRows > 0) {
                return await Post.getById(postId);
            }
            return null;
        } catch (error) {
            console.error('Error updating post:', error);
            throw error;
        }
    }

    // Approve post (admin only)
    static async approve(postId, adminId) {
        const query = `
            UPDATE posts 
            SET status = 'approved', approved_by = ?, rejection_reason = NULL
            WHERE post_id = ? AND status = 'pending'
        `;
        
        try {
            const [result] = await db.execute(query, [adminId, postId]);
            if (result.affectedRows > 0) {
                return await Post.getById(postId);
            }
            return null;
        } catch (error) {
            console.error('Error approving post:', error);
            throw error;
        }
    }

    // Reject post (admin only)
    static async reject(postId, reason) {
        const query = `
            UPDATE posts 
            SET status = 'rejected', rejection_reason = ?
            WHERE post_id = ? AND status = 'pending'
        `;
        
        try {
            const [result] = await db.execute(query, [reason, postId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error rejecting post:', error);
            throw error;
        }
    }

    // Delete post (hard delete by admin)
    static async delete(postId) {
        const query = `
            UPDATE posts 
            SET status = 'deleted'
            WHERE post_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [postId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting post:', error);
            throw error;
        }
    }

    // Get post statistics
    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total_posts,
                COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_posts,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_posts,
                COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_posts,
                COUNT(CASE WHEN DATE(created_at) = CURDATE() AND status = 'approved' THEN 1 END) as today_posts
            FROM posts
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows[0];
        } catch (error) {
            console.error('Error getting post stats:', error);
            throw error;
        }
    }

    // Get post like details
    static async getLikes(postId, page = 1, limit = 10) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT pl.*, u.name as user_name, u.email as user_email
            FROM post_likes pl
            LEFT JOIN users u ON pl.user_id = u.user_id
            WHERE pl.post_id = ?
            ORDER BY pl.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [postId]);
            return rows;
        } catch (error) {
            console.error('Error getting post likes:', error);
            throw error;
        }
    }

    // Check if user liked the post
    static async isLikedByUser(postId, userId) {
        const query = `
            SELECT COUNT(*) as count
            FROM post_likes
            WHERE post_id = ? AND user_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [postId, userId]);
            return rows[0].count > 0;
        } catch (error) {
            console.error('Error checking if post is liked:', error);
            throw error;
        }
    }

    // Toggle reaction on post (supports multiple reaction types)
    static async toggleReaction(postId, userId, reactionType = 'like') {
        const connection = await db.getConnection();
        
        try {
            await connection.beginTransaction();
            
            // Valid reaction types
            const validReactions = ['like', 'love', 'haha', 'wow', 'sad', 'angry'];
            if (!validReactions.includes(reactionType)) {
                reactionType = 'like'; // Default to like if invalid
            }
            
            // Check if user already has a reaction on this post
            const [existing] = await connection.execute(
                'SELECT reaction_type FROM post_likes WHERE post_id = ? AND user_id = ?',
                [postId, userId]
            );
            
            let currentReaction;
            let isReacted;
            
            if (existing.length > 0) {
                currentReaction = existing[0].reaction_type;
                
                if (currentReaction === reactionType) {
                    // Remove reaction (same reaction clicked again = unlike)
                    await connection.execute(
                        'DELETE FROM post_likes WHERE post_id = ? AND user_id = ?',
                        [postId, userId]
                    );
                    isReacted = false;
                } else {
                    // Update reaction type
                    await connection.execute(
                        'UPDATE post_likes SET reaction_type = ?, created_at = NOW() WHERE post_id = ? AND user_id = ?',
                        [reactionType, postId, userId]
                    );
                    isReacted = true;
                }
            } else {
                // Add new reaction
                await connection.execute(
                    'INSERT INTO post_likes (post_id, user_id, reaction_type, created_at) VALUES (?, ?, ?, NOW())',
                    [postId, userId, reactionType]
                );
                isReacted = true;
            }
            
            // Get total reactions count (all types)
            const [countResult] = await connection.execute(
                'SELECT COUNT(*) as reactions_count FROM post_likes WHERE post_id = ?',
                [postId]
            );
            
            // Get reaction breakdown
            const [reactionsBreakdown] = await connection.execute(
                `SELECT reaction_type, COUNT(*) as count 
                 FROM post_likes 
                 WHERE post_id = ? 
                 GROUP BY reaction_type`,
                [postId]
            );
            
            // Get user's current reaction (if any)
            const [userReaction] = await connection.execute(
                'SELECT reaction_type FROM post_likes WHERE post_id = ? AND user_id = ?',
                [postId, userId]
            );
            
            await connection.commit();
            
            const reactions = {};
            reactionsBreakdown.forEach(r => {
                reactions[r.reaction_type] = parseInt(r.count);
            });
            
            const finalReaction = userReaction.length > 0 ? userReaction[0].reaction_type : null;
            
            console.log('[Post Model] toggleReaction returning:', {
                liked: isReacted,
                reaction: finalReaction,
                reactions_count: countResult[0].reactions_count,
                reactions: reactions
            });
            
            return {
                liked: isReacted,
                reaction: finalReaction,
                reaction_type: finalReaction,  // Add alias
                reactions_count: countResult[0].reactions_count,
                reactions: reactions
            };
            
        } catch (error) {
            await connection.rollback();
            console.error('Error toggling reaction:', error);
            throw error;
        } finally {
            connection.release();
        }
    }

    // Toggle like on post (backward compatibility)
    static async toggleLike(postId, userId) {
        return await this.toggleReaction(postId, userId, 'like');
    }

    // Report post
    static async report(postId, userId, reason, description = '') {
        const query = `
            INSERT INTO post_reports (post_id, reported_by, reason, description, created_at, status)
            VALUES (?, ?, ?, ?, NOW(), 'pending')
        `;
        
        try {
            const [result] = await db.execute(query, [postId, userId, reason, description]);
            return result.insertId;
        } catch (error) {
            console.error('Error reporting post:', error);
            throw error;
        }
    }

    // Get post reports
    static async getReports(postId) {
        const query = `
            SELECT pr.*, u.name as reported_by_name
            FROM post_reports pr
            LEFT JOIN users u ON pr.reported_by = u.user_id
            WHERE pr.post_id = ? AND pr.status = 'pending'
            ORDER BY pr.created_at DESC
        `;
        
        try {
            const [rows] = await db.execute(query, [postId]);
            return rows;
        } catch (error) {
            console.error('Error getting post reports:', error);
            throw error;
        }
    }

    // Resolve post report (admin)
    static async resolveReport(reportId) {
        const query = `
            UPDATE post_reports 
            SET status = 'resolved'
            WHERE report_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [reportId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error resolving report:', error);
            throw error;
        }
    }
}

module.exports = Post;
