const db = require('../config/database');

class Post {
    constructor(data) {
        this.post_id = data.post_id;
        this.user_id = data.user_id;
        this.title = data.title;
        this.content = data.content;
        this.image_url = data.image_url;
        this.created_at = data.created_at;
        this.status = data.status || 'active';
    }

    // Create a new post
    static async create(postData) {
        const { user_id, title, content, image_url } = postData;
        
        const query = `
            INSERT INTO posts (user_id, title, content, image_url, created_at, status)
            VALUES (?, ?, ?, ?, NOW(), 'active')
        `;
        
        try {
            const [result] = await db.execute(query, [user_id, title, content, image_url]);
            return await Post.getById(result.insertId);
        } catch (error) {
            console.error('Error creating post:', error);
            throw error;
        }
    }

    // Get post by ID with user information
    static async getById(postId) {
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email,
                   (SELECT COUNT(*) FROM comments WHERE post_id = p.post_id) as comments_count,
                   (SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id) as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.post_id = ? AND p.status = 'active'
        `;
        
        try {
            const [rows] = await db.execute(query, [postId]);
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting post by ID:', error);
            throw error;
        }
    }

    // Get all posts with pagination
    static async getAll(page = 1, limit = 10, filter = 'recent') {
        const offset = (page - 1) * limit;
        let orderBy = 'p.created_at DESC';
        
        switch (filter) {
            case 'popular':
                orderBy = 'likes_count DESC, p.created_at DESC';
                break;
            case 'oldest':
                orderBy = 'p.created_at ASC';
                break;
        }

        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email,
                   (SELECT COUNT(*) FROM comments WHERE post_id = p.post_id) as comments_count,
                   (SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id) as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.status = 'active'
            ORDER BY ${orderBy}
            LIMIT ? OFFSET ?
        `;
        
        try {
            const [rows] = await db.execute(query, [limit, offset]);
            return rows;
        } catch (error) {
            console.error('Error getting all posts:', error);
            throw error;
        }
    }

    // Get posts by user ID
    static async getByUserId(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email,
                   (SELECT COUNT(*) FROM comments WHERE post_id = p.post_id) as comments_count,
                   (SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id) as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.user_id = ? AND p.status = 'active'
            ORDER BY p.created_at DESC
            LIMIT ? OFFSET ?
        `;
        
        try {
            const [rows] = await db.execute(query, [userId, limit, offset]);
            return rows;
        } catch (error) {
            console.error('Error getting posts by user ID:', error);
            throw error;
        }
    }

    // Search posts
    static async search(searchTerm, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email,
                   (SELECT COUNT(*) FROM comments WHERE post_id = p.post_id) as comments_count,
                   (SELECT COUNT(*) FROM post_likes WHERE post_id = p.post_id) as likes_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.status = 'active' 
            AND (p.title LIKE ? OR p.content LIKE ? OR u.name LIKE ?)
            ORDER BY p.created_at DESC
            LIMIT ? OFFSET ?
        `;
        
        const searchPattern = `%${searchTerm}%`;
        
        try {
            const [rows] = await db.execute(query, [searchPattern, searchPattern, searchPattern, limit, offset]);
            return rows;
        } catch (error) {
            console.error('Error searching posts:', error);
            throw error;
        }
    }

    // Update post
    static async update(postId, updateData) {
        const { title, content, image_url } = updateData;
        
        const query = `
            UPDATE posts 
            SET title = ?, content = ?, image_url = ?
            WHERE post_id = ? AND status = 'active'
        `;
        
        try {
            const [result] = await db.execute(query, [title, content, image_url, postId]);
            if (result.affectedRows > 0) {
                return await Post.getById(postId);
            }
            return null;
        } catch (error) {
            console.error('Error updating post:', error);
            throw error;
        }
    }

    // Soft delete post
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
                COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today_posts,
                COUNT(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) as week_posts
            FROM posts 
            WHERE status = 'active'
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows[0];
        } catch (error) {
            console.error('Error getting post stats:', error);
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

    // Toggle like on post
    static async toggleLike(postId, userId) {
        const connection = await db.getConnection();
        
        try {
            await connection.beginTransaction();
            
            // Check if already liked
            const [existing] = await connection.execute(
                'SELECT COUNT(*) as count FROM post_likes WHERE post_id = ? AND user_id = ?',
                [postId, userId]
            );
            
            let isLiked;
            if (existing[0].count > 0) {
                // Unlike
                await connection.execute(
                    'DELETE FROM post_likes WHERE post_id = ? AND user_id = ?',
                    [postId, userId]
                );
                isLiked = false;
            } else {
                // Like
                await connection.execute(
                    'INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, NOW())',
                    [postId, userId]
                );
                isLiked = true;
            }
            
            // Get updated like count
            const [countResult] = await connection.execute(
                'SELECT COUNT(*) as likes_count FROM post_likes WHERE post_id = ?',
                [postId]
            );
            
            await connection.commit();
            
            return {
                is_liked: isLiked,
                likes_count: countResult[0].likes_count
            };
            
        } catch (error) {
            await connection.rollback();
            console.error('Error toggling like:', error);
            throw error;
        } finally {
            connection.release();
        }
    }

    // Report post
    static async report(postId, userId, reason) {
        const query = `
            INSERT INTO post_reports (post_id, user_id, reason, created_at)
            VALUES (?, ?, ?, NOW())
        `;
        
        try {
            const [result] = await db.execute(query, [postId, userId, reason]);
            return result.insertId;
        } catch (error) {
            console.error('Error reporting post:', error);
            throw error;
        }
    }
}

module.exports = Post;

