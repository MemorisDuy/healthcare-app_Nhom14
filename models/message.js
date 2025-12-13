const db = require('../config/database');

class Message {
    constructor(data) {
        this.messageId = data.message_id;
        this.senderId = data.sender_id;
        this.receiverId = data.receiver_id;
        this.content = data.content;
        this.sentAt = data.sent_at;
        this.isRead = data.is_read;
    }

    // Create a new message
    static async create(messageData) {
        const { senderId, receiverId, content } = messageData;
        
        const query = `
            INSERT INTO messages (sender_id, receiver_id, content, sent_at, is_read)
            VALUES (?, ?, ?, NOW(), FALSE)
        `;
        
        try {
            const [result] = await db.execute(query, [senderId, receiverId, content]);
            return await Message.getById(result.insertId);
        } catch (error) {
            console.error('Error creating message:', error);
            throw error;
        }
    }

    // Get message by ID with user information
    static async getById(messageId) {
        const query = `
            SELECT m.*, 
                   COALESCE(s.name, s.username, 'Unknown') as sender_name, 
                   s.email as sender_email,
                   s.username as sender_username,
                   COALESCE(r.name, r.username, 'Unknown') as receiver_name, 
                   r.email as receiver_email,
                   r.username as receiver_username
            FROM messages m
            LEFT JOIN users s ON m.sender_id = s.user_id
            LEFT JOIN users r ON m.receiver_id = r.user_id
            WHERE m.message_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [messageId]);
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting message by ID:', error);
            throw error;
        }
    }

    // Get messages between two users
    static async getConversation(userId1, userId2, page = 1, limit = 50) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 50));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT m.*, 
                   COALESCE(s.name, s.username, 'Unknown') as sender_name, 
                   s.email as sender_email,
                   s.username as sender_username,
                   COALESCE(r.name, r.username, 'Unknown') as receiver_name, 
                   r.email as receiver_email,
                   r.username as receiver_username
            FROM messages m
            LEFT JOIN users s ON m.sender_id = s.user_id
            LEFT JOIN users r ON m.receiver_id = r.user_id
            WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR 
                   (m.sender_id = ? AND m.receiver_id = ?))
            ORDER BY m.sent_at ASC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, [userId1, userId2, userId2, userId1]);
            return rows;
        } catch (error) {
            console.error('Error getting conversation:', error);
            throw error;
        }
    }

    // Get public messages (where receiver_id is NULL)
    static async getPublicMessages(page = 1, limit = 50) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 50));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT m.*, 
                   s.name as sender_name, s.email as sender_email
            FROM messages m
            LEFT JOIN users s ON m.sender_id = s.user_id
            WHERE m.receiver_id IS NULL
            ORDER BY m.sent_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query, []);
            return rows.reverse(); // Return in chronological order
        } catch (error) {
            console.error('Error getting public messages:', error);
            throw error;
        }
    }

    // Get user's conversations (list of users they've chatted with)
    static async getUserConversations(userId) {
        const query = `
            SELECT DISTINCT 
                CASE 
                    WHEN sender_id = ? THEN receiver_id 
                    ELSE sender_id 
                END as other_user_id,
                u.name as other_user_name,
                u.email as other_user_email,
                MAX(m.sent_at) as last_message_time,
                (SELECT content FROM messages m2 
                 WHERE ((m2.sender_id = ? AND m2.receiver_id = other_user_id) OR 
                        (m2.sender_id = other_user_id AND m2.receiver_id = ?))
                 ORDER BY m2.sent_at DESC LIMIT 1) as last_message_content,
                (SELECT COUNT(*) FROM messages m3 
                 WHERE m3.sender_id = other_user_id AND m3.receiver_id = ? AND m3.is_read = FALSE) as unread_count
            FROM messages m
            LEFT JOIN users u ON (CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END) = u.user_id
            WHERE (sender_id = ? OR receiver_id = ?) AND receiver_id IS NOT NULL
            GROUP BY other_user_id, u.name, u.email
            ORDER BY last_message_time DESC
        `;
        
        try {
            const [rows] = await db.execute(query, [userId, userId, userId, userId, userId, userId, userId]);
            return rows;
        } catch (error) {
            console.error('Error getting user conversations:', error);
            throw error;
        }
    }

    // Get unread messages for a user
    static async getUnreadMessages(userId) {
        const query = `
            SELECT m.*, 
                   s.name as sender_name, s.email as sender_email
            FROM messages m
            LEFT JOIN users s ON m.sender_id = s.user_id
            WHERE m.receiver_id = ? AND m.is_read = FALSE
            ORDER BY m.sent_at ASC
        `;
        
        try {
            const [rows] = await db.execute(query, [userId]);
            return rows;
        } catch (error) {
            console.error('Error getting unread messages:', error);
            throw error;
        }
    }

    // Mark messages as read
    static async markAsRead(messageIds, userId) {
        if (!Array.isArray(messageIds) || messageIds.length === 0) {
            return 0;
        }
        
        const placeholders = messageIds.map(() => '?').join(',');
        const query = `
            UPDATE messages 
            SET is_read = TRUE
            WHERE message_id IN (${placeholders}) AND receiver_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [...messageIds, userId]);
            return result.affectedRows;
        } catch (error) {
            console.error('Error marking messages as read:', error);
            throw error;
        }
    }

    // Mark all messages in a conversation as read
    static async markConversationAsRead(userId1, userId2) {
        const query = `
            UPDATE messages 
            SET is_read = TRUE
            WHERE ((sender_id = ? AND receiver_id = ?) OR 
                   (sender_id = ? AND receiver_id = ?)) 
            AND is_read = FALSE
        `;
        
        try {
            const [result] = await db.execute(query, [userId2, userId1, userId1, userId2]);
            return result.affectedRows;
        } catch (error) {
            console.error('Error marking conversation as read:', error);
            throw error;
        }
    }

    // Get all messages with pagination (Admin)
    static async getAll(page = 1, limit = 20, isPublic = null) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        let whereClause = '';
        let queryParams = [];
        
        if (isPublic !== null) {
            whereClause = 'WHERE m.is_public = ?';
            queryParams.push(isPublic === 'true' ? 1 : 0);
        }
        
        const query = `
            SELECT m.*, 
                   COALESCE(s.name, s.username, 'Unknown') as sender_name,
                   COALESCE(r.name, r.username, 'Unknown') as receiver_name
            FROM messages m
            LEFT JOIN users s ON m.sender_id = s.user_id
            LEFT JOIN users r ON m.receiver_id = r.user_id
            ${whereClause}
            ORDER BY m.sent_at DESC
            LIMIT ? OFFSET ?
        `;

        try {
            const [rows] = await db.execute(query, [...queryParams, safeLimit, safeOffset]);
            return rows;
        } catch (error) {
            console.error('Error getting all messages:', error);
            throw error;
        }
    }

    // Get message statistics
    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total_messages,
                COUNT(CASE WHEN DATE(sent_at) = CURDATE() THEN 1 END) as today_messages,
                COUNT(CASE WHEN DATE(sent_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) as week_messages,
                COUNT(CASE WHEN is_read = FALSE THEN 1 END) as unread_messages
            FROM messages
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows[0];
        } catch (error) {
            console.error('Error getting message stats:', error);
            throw error;
        }
    }

    // Get online users (users who have been active in the last 5 minutes)
    static async getOnlineUsers() {
        const query = `
            SELECT DISTINCT u.user_id, u.name, u.email, u.last_login
            FROM users u
            WHERE u.last_login >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)
            ORDER BY u.last_login DESC
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows;
        } catch (error) {
            console.error('Error getting online users:', error);
            throw error;
        }
    }

    // Delete message
    static async delete(messageId, userId) {
        const query = `
            DELETE FROM messages 
            WHERE message_id = ? AND sender_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [messageId, userId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting message:', error);
            throw error;
        }
    }

    // Get recent messages for a user (both sent and received)
    static async getRecentMessages(userId, limit = 20) {
        const query = `
            SELECT m.*, 
                   s.name as sender_name, s.email as sender_email,
                   r.name as receiver_name, r.email as receiver_email
            FROM messages m
            LEFT JOIN users s ON m.sender_id = s.user_id
            LEFT JOIN users r ON m.receiver_id = r.user_id
            WHERE m.sender_id = ? OR m.receiver_id = ?
            ORDER BY m.sent_at DESC
            LIMIT ?
        `;
        
        try {
            const [rows] = await db.execute(query, [userId, userId, limit]);
            return rows;
        } catch (error) {
            console.error('Error getting recent messages:', error);
            throw error;
        }
    }

    // Check if user can access message
    static async canAccess(messageId, userId) {
        const query = `
            SELECT COUNT(*) as count
            FROM messages
            WHERE message_id = ? AND (sender_id = ? OR receiver_id = ?)
        `;
        
        try {
            const [rows] = await db.execute(query, [messageId, userId, userId]);
            return rows[0].count > 0;
        } catch (error) {
            console.error('Error checking message access:', error);
            throw error;
        }
    }
}

module.exports = Message;
