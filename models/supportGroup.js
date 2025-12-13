const db = require('../config/database');

class SupportGroup {
    constructor(data) {
        this.group_id = data.group_id;
        this.name = data.name;
        this.description = data.description;
        this.category = data.category;
        this.is_public = data.is_public;
        this.created_by = data.created_by;
        this.created_at = data.created_at;
        this.member_count = data.member_count || 0;
        this.post_count = data.post_count || 0;
    }

    // Create a new support group
    static async create(groupData) {
        const { name, description, category, isPublic, createdBy } = groupData;
        
        const query = `
            INSERT INTO support_groups (name, description, category, is_public, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;
        
        try {
            const [result] = await db.execute(query, [name, description, category, isPublic, createdBy]);
            return await SupportGroup.getById(result.insertId);
        } catch (error) {
            console.error('Error creating support group:', error);
            throw error;
        }
    }

    // Get group by ID
    static async getById(groupId) {
        const query = `
            SELECT sg.*, u.name as creator_name, u.email as creator_email,
                   (SELECT COUNT(*) FROM group_members WHERE group_id = sg.group_id) as member_count,
                   (SELECT COUNT(*) FROM group_posts WHERE group_id = sg.group_id) as post_count
            FROM support_groups sg
            LEFT JOIN users u ON sg.created_by = u.user_id
            WHERE sg.group_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [groupId]);
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting support group by ID:', error);
            throw error;
        }
    }

    // Get all groups with pagination
    static async getAll(page = 1, limit = 20, category = null, isPublic = true) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        let whereClause = 'WHERE sg.is_public = ?';
        let queryParams = [isPublic];
        
        if (category) {
            whereClause += ' AND sg.category = ?';
            queryParams.push(category);
        }

        const query = `
            SELECT sg.*, u.name as creator_name, u.email as creator_email,
                   (SELECT COUNT(*) FROM group_members WHERE group_id = sg.group_id) as member_count,
                   (SELECT COUNT(*) FROM group_posts WHERE group_id = sg.group_id) as post_count
            FROM support_groups sg
            LEFT JOIN users u ON sg.created_by = u.user_id
            ${whereClause}
            ORDER BY sg.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, queryParams);
            return rows;
        } catch (error) {
            console.error('Error getting support groups:', error);
            throw error;
        }
    }

    // Get groups by category
    static async getByCategory(category, page = 1, limit = 20) {
        return await SupportGroup.getAll(page, limit, category, true);
    }

    // Get user's groups
    static async getUserGroups(userId, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT sg.*, u.name as creator_name, u.email as creator_email,
                   gm.role as user_role, gm.joined_at,
                   (SELECT COUNT(*) FROM group_members WHERE group_id = sg.group_id) as member_count,
                   (SELECT COUNT(*) FROM group_posts WHERE group_id = sg.group_id) as post_count
            FROM support_groups sg
            LEFT JOIN users u ON sg.created_by = u.user_id
            INNER JOIN group_members gm ON sg.group_id = gm.group_id
            WHERE gm.user_id = ?
            ORDER BY gm.joined_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [userId]);
            return rows;
        } catch (error) {
            console.error('Error getting user groups:', error);
            throw error;
        }
    }

    // Search groups
    static async search(searchTerm, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT sg.*, u.name as creator_name, u.email as creator_email,
                   (SELECT COUNT(*) FROM group_members WHERE group_id = sg.group_id) as member_count,
                   (SELECT COUNT(*) FROM group_posts WHERE group_id = sg.group_id) as post_count
            FROM support_groups sg
            LEFT JOIN users u ON sg.created_by = u.user_id
            WHERE sg.is_public = TRUE 
            AND (sg.name LIKE ? OR sg.description LIKE ? OR sg.category LIKE ?)
            ORDER BY sg.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        const searchPattern = `%${searchTerm}%`;
        
        try {
            const [rows] = await db.execute(query, [searchPattern, searchPattern, searchPattern]);
            return rows;
        } catch (error) {
            console.error('Error searching support groups:', error);
            throw error;
        }
    }

    // Join group
    static async joinGroup(groupId, userId) {
        const query = `
            INSERT INTO group_members (group_id, user_id, role, joined_at)
            VALUES (?, ?, 'member', NOW())
            ON DUPLICATE KEY UPDATE joined_at = NOW()
        `;
        
        try {
            const [result] = await db.execute(query, [groupId, userId]);
            return result.insertId > 0 || result.affectedRows > 0;
        } catch (error) {
            console.error('Error joining group:', error);
            throw error;
        }
    }

    // Leave group
    static async leaveGroup(groupId, userId) {
        const query = `
            DELETE FROM group_members
            WHERE group_id = ? AND user_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [groupId, userId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error leaving group:', error);
            throw error;
        }
    }

    // Check if user is member
    static async isMember(groupId, userId) {
        const query = `
            SELECT COUNT(*) as count
            FROM group_members
            WHERE group_id = ? AND user_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [groupId, userId]);
            return rows[0].count > 0;
        } catch (error) {
            console.error('Error checking group membership:', error);
            throw error;
        }
    }

    // Get group members
    static async getMembers(groupId, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT gm.*, u.name, u.email, u.role as user_role, u.is_verified
            FROM group_members gm
            LEFT JOIN users u ON gm.user_id = u.user_id
            WHERE gm.group_id = ?
            ORDER BY gm.joined_at ASC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [groupId]);
            return rows;
        } catch (error) {
            console.error('Error getting group members:', error);
            throw error;
        }
    }

    // Update group
    static async update(groupId, updateData) {
        const { name, description, category, isPublic } = updateData;
        
        const query = `
            UPDATE support_groups 
            SET name = ?, description = ?, category = ?, is_public = ?
            WHERE group_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [name, description, category, isPublic, groupId]);
            if (result.affectedRows > 0) {
                return await SupportGroup.getById(groupId);
            }
            return null;
        } catch (error) {
            console.error('Error updating support group:', error);
            throw error;
        }
    }

    // Delete group
    static async delete(groupId) {
        const query = `
            DELETE FROM support_groups 
            WHERE group_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [groupId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting support group:', error);
            throw error;
        }
    }

    // Get group statistics
    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total_groups,
                COUNT(CASE WHEN is_public = TRUE THEN 1 END) as public_groups,
                COUNT(CASE WHEN is_public = FALSE THEN 1 END) as private_groups,
                COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today_groups,
                COUNT(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) as week_groups
            FROM support_groups
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows[0];
        } catch (error) {
            console.error('Error getting support group stats:', error);
            throw error;
        }
    }

    // Get popular categories
    static async getPopularCategories(limit = 10) {
        const query = `
            SELECT category, COUNT(*) as group_count
            FROM support_groups
            WHERE is_public = TRUE
            GROUP BY category
            ORDER BY group_count DESC
            LIMIT ?
        `;
        
        try {
            const [rows] = await db.execute(query, [limit]);
            return rows;
        } catch (error) {
            console.error('Error getting popular categories:', error);
            throw error;
        }
    }

    // Get group posts
    static async getPosts(groupId, page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT gp.*, u.name as author_name, u.email as author_email, u.role as author_role, u.is_verified,
                   (SELECT COUNT(*) FROM comments WHERE post_id = gp.post_id) as comments_count,
                   (SELECT COUNT(*) FROM post_likes WHERE post_id = gp.post_id) as likes_count
            FROM group_posts gp
            LEFT JOIN users u ON gp.user_id = u.user_id
            WHERE gp.group_id = ? AND gp.status = 'approved'
            ORDER BY gp.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [groupId]);
            return rows;
        } catch (error) {
            console.error('Error getting group posts:', error);
            throw error;
        }
    }

    // Create group post
    static async createPost(groupId, userId, postData) {
        const { title, content, imageUrl } = postData;
        
        const query = `
            INSERT INTO group_posts (group_id, user_id, title, content, image_url, created_at, status)
            VALUES (?, ?, ?, ?, ?, NOW(), 'approved')
        `;
        
        try {
            const [result] = await db.execute(query, [groupId, userId, title, content, imageUrl]);
            return result.insertId;
        } catch (error) {
            console.error('Error creating group post:', error);
            throw error;
        }
    }
}

module.exports = SupportGroup;
