const db = require('../config/database');

class Comment {
    constructor(data) {
        this.comment_id = data.comment_id;
        this.post_id = data.post_id;
        this.user_id = data.user_id;
        this.content = data.content;
        this.created_at = data.created_at;
    }

    // Create a new comment
    static async create(commentData) {
        const { postId, userId, content } = commentData;
        
        const query = `
            INSERT INTO comments (post_id, user_id, content, created_at)
            VALUES (?, ?, ?, NOW())
        `;
        
        try {
            const [result] = await db.execute(query, [postId, userId, content]);
            return await Comment.getById(result.insertId);
        } catch (error) {
            console.error('Error creating comment:', error);
            throw error;
        }
    }

    // Get comment by ID with user information
    static async getById(commentId) {
        const query = `
            SELECT c.*, u.name as user_name, u.email as user_email
            FROM comments c
            LEFT JOIN users u ON c.user_id = u.user_id
            WHERE c.comment_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [commentId]);
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting comment by ID:', error);
            throw error;
        }
    }

    // Get all comments for a post
    static async getByPostId(postId, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT c.*, u.name as user_name, u.email as user_email
            FROM comments c
            LEFT JOIN users u ON c.user_id = u.user_id
            WHERE c.post_id = ?
            ORDER BY c.created_at ASC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [postId]);
            return rows;
        } catch (error) {
            console.error('Error getting comments by post ID:', error);
            throw error;
        }
    }

    // Get comments by user ID
    static async getByUserId(userId, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT c.*, u.name as user_name, u.email as user_email,
                   p.title as post_title
            FROM comments c
            LEFT JOIN users u ON c.user_id = u.user_id
            LEFT JOIN posts p ON c.post_id = p.post_id
            WHERE c.user_id = ?
            ORDER BY c.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [userId]);
            return rows;
        } catch (error) {
            console.error('Error getting comments by user ID:', error);
            throw error;
        }
    }

    // Update comment
    static async update(commentId, content) {
        const query = `
            UPDATE comments 
            SET content = ?
            WHERE comment_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [content, commentId]);
            if (result.affectedRows > 0) {
                return await Comment.getById(commentId);
            }
            return null;
        } catch (error) {
            console.error('Error updating comment:', error);
            throw error;
        }
    }

    // Delete comment
    static async delete(commentId) {
        const query = `
            DELETE FROM comments 
            WHERE comment_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [commentId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting comment:', error);
            throw error;
        }
    }

    // Get comment statistics
    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total_comments,
                COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today_comments,
                COUNT(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) as week_comments
            FROM comments
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows[0];
        } catch (error) {
            console.error('Error getting comment stats:', error);
            throw error;
        }
    }

    // Get most active commenters
    static async getTopCommenters(limit = 10) {
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 10));
        const query = `
            SELECT u.user_id, u.name, u.email, COUNT(c.comment_id) as comment_count
            FROM users u
            LEFT JOIN comments c ON u.user_id = c.user_id
            GROUP BY u.user_id, u.name, u.email
            ORDER BY comment_count DESC
            LIMIT ?
        `;
        
        try {
            const [rows] = await db.execute(query, [parseInt(safeLimit)]);
            return rows;
        } catch (error) {
            console.error('Error getting top commenters:', error);
            throw error;
        }
    }

    // Get recent comments across all posts
    static async getRecent(limit = 10) {
        const query = `
            SELECT c.*, u.name as user_name, u.email as user_email,
                   p.title as post_title, p.post_id
            FROM comments c
            LEFT JOIN users u ON c.user_id = u.user_id
            LEFT JOIN posts p ON c.post_id = p.post_id
            WHERE p.status = 'active'
            ORDER BY c.created_at DESC
            LIMIT ?
        `;
        
        try {
            const [rows] = await db.execute(query, [limit]);
            return rows;
        } catch (error) {
            console.error('Error getting recent comments:', error);
            throw error;
        }
    }

    // Check if comment belongs to user
    static async isOwner(commentId, userId) {
        const query = `
            SELECT COUNT(*) as count
            FROM comments
            WHERE comment_id = ? AND user_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [commentId, userId]);
            return rows[0].count > 0;
        } catch (error) {
            console.error('Error checking comment ownership:', error);
            throw error;
        }
    }

    // Get comment count for a post
    static async getCountByPostId(postId) {
        const query = `
            SELECT COUNT(*) as count
            FROM comments
            WHERE post_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [postId]);
            return rows[0].count;
        } catch (error) {
            console.error('Error getting comment count:', error);
            throw error;
        }
    }
}

module.exports = Comment;
