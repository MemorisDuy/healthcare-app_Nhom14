const db = require('../config/database');

class Follower {
    // Follow a user
    static async follow(followerId, followingId) {
        // Prevent self-following
        if (followerId === followingId) {
            throw new Error('Không thể theo dõi chính mình');
        }

        const query = `
            INSERT INTO user_followers (follower_id, following_id, created_at)
            VALUES (?, ?, NOW())
            ON DUPLICATE KEY UPDATE created_at = NOW()
        `;
        
        try {
            const [result] = await db.execute(query, [followerId, followingId]);
            return result.insertId > 0 ? true : false;
        } catch (error) {
            console.error('Error following user:', error);
            throw error;
        }
    }

    // Unfollow a user
    static async unfollow(followerId, followingId) {
        const query = `
            DELETE FROM user_followers
            WHERE follower_id = ? AND following_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [followerId, followingId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error unfollowing user:', error);
            throw error;
        }
    }

    // Check if user follows another user
    static async isFollowing(followerId, followingId) {
        const query = `
            SELECT COUNT(*) as count
            FROM user_followers
            WHERE follower_id = ? AND following_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [followerId, followingId]);
            return rows[0].count > 0;
        } catch (error) {
            console.error('Error checking if following:', error);
            throw error;
        }
    }

    // Get user's followers
    static async getFollowers(userId, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT u.user_id, u.username, u.email, u.role,
                   (SELECT COUNT(*) FROM user_followers WHERE following_id = u.user_id) as followers_count,
                   (SELECT COUNT(*) FROM user_followers WHERE follower_id = u.user_id) as following_count
            FROM user_followers uf
            LEFT JOIN users u ON uf.follower_id = u.user_id
            WHERE uf.following_id = ?
            ORDER BY uf.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [userId]);
            return rows;
        } catch (error) {
            console.error('Error getting followers:', error);
            throw error;
        }
    }

    // Get user's following list
    static async getFollowing(userId, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT u.user_id, u.username, u.email, u.role,
                   (SELECT COUNT(*) FROM user_followers WHERE following_id = u.user_id) as followers_count,
                   (SELECT COUNT(*) FROM user_followers WHERE follower_id = u.user_id) as following_count
            FROM user_followers uf
            LEFT JOIN users u ON uf.following_id = u.user_id
            WHERE uf.follower_id = ?
            ORDER BY uf.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [userId]);
            return rows;
        } catch (error) {
            console.error('Error getting following:', error);
            throw error;
        }
    }

    // Get user's follower count
    static async getFollowerCount(userId) {
        const query = `
            SELECT COUNT(*) as count
            FROM user_followers
            WHERE following_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [userId]);
            return rows[0].count;
        } catch (error) {
            console.error('Error getting follower count:', error);
            throw error;
        }
    }

    // Get user's following count
    static async getFollowingCount(userId) {
        const query = `
            SELECT COUNT(*) as count
            FROM user_followers
            WHERE follower_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [userId]);
            return rows[0].count;
        } catch (error) {
            console.error('Error getting following count:', error);
            throw error;
        }
    }

    // Get mutual followers (people both users follow)
    static async getMutualFollowers(userId1, userId2) {
        const query = `
            SELECT u.user_id, u.username, u.email, u.role
            FROM user_followers uf1
            INNER JOIN user_followers uf2 ON uf1.following_id = uf2.following_id
            LEFT JOIN users u ON uf1.following_id = u.user_id
            WHERE uf1.follower_id = ? AND uf2.follower_id = ?
            AND uf1.following_id != ? AND uf1.following_id != ?
        `;
        
        try {
            const [rows] = await db.execute(query, [userId1, userId2, userId1, userId2]);
            return rows;
        } catch (error) {
            console.error('Error getting mutual followers:', error);
            throw error;
        }
    }
}

module.exports = Follower;
