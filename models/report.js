const db = require('../config/database');

class Report {
    // Create a new report
    static async create(reportData) {
        const { postId, reportedBy, reason, description } = reportData;
        
        const query = `
            INSERT INTO post_reports (post_id, reported_by, reason, description, created_at, status)
            VALUES (?, ?, ?, ?, NOW(), 'pending')
        `;
        
        try {
            const [result] = await db.execute(query, [postId, reportedBy, reason, description || '']);
            return result.insertId;
        } catch (error) {
            console.error('Error creating report:', error);
            throw error;
        }
    }

    // Get all pending reports
    static async getPending(page = 1, limit = 20) {
        const safePage = Math.max(1, parseInt(page) || 1);
        const safeLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
        const safeOffset = Math.floor((safePage - 1) * safeLimit);
        
        const query = `
            SELECT pr.*, u.name as reported_by_name, u.email as reported_by_email,
                   p.title as post_title, p.content as post_content,
                   pu.name as post_author_name
            FROM post_reports pr
            LEFT JOIN users u ON pr.reported_by = u.user_id
            LEFT JOIN posts p ON pr.post_id = p.post_id
            LEFT JOIN users pu ON p.user_id = pu.user_id
            WHERE pr.status = 'pending'
            ORDER BY pr.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows;
        } catch (error) {
            console.error('Error getting pending reports:', error);
            throw error;
        }
    }

    // Get reports by post
    static async getByPostId(postId) {
        const query = `
            SELECT pr.*, u.name as reported_by_name, u.email as reported_by_email
            FROM post_reports pr
            LEFT JOIN users u ON pr.reported_by = u.user_id
            WHERE pr.post_id = ?
            ORDER BY pr.created_at DESC
        `;
        
        try {
            const [rows] = await db.execute(query, [postId]);
            return rows;
        } catch (error) {
            console.error('Error getting reports by post ID:', error);
            throw error;
        }
    }

    // Get report by ID
    static async getById(reportId) {
        const query = `
            SELECT pr.*, u.name as reported_by_name, u.email as reported_by_email,
                   p.title as post_title, p.content as post_content,
                   pu.name as post_author_name
            FROM post_reports pr
            LEFT JOIN users u ON pr.reported_by = u.user_id
            LEFT JOIN posts p ON pr.post_id = p.post_id
            LEFT JOIN users pu ON p.user_id = pu.user_id
            WHERE pr.report_id = ?
        `;
        
        try {
            const [rows] = await db.execute(query, [reportId]);
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting report by ID:', error);
            throw error;
        }
    }

    // Review report (set status to reviewed)
    static async review(reportId, adminNotes) {
        const query = `
            UPDATE post_reports 
            SET status = 'reviewed', admin_notes = ?
            WHERE report_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [adminNotes || '', reportId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error reviewing report:', error);
            throw error;
        }
    }

    // Resolve report (set status to resolved)
    static async resolve(reportId) {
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

    // Delete report
    static async delete(reportId) {
        const query = `
            DELETE FROM post_reports
            WHERE report_id = ?
        `;
        
        try {
            const [result] = await db.execute(query, [reportId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting report:', error);
            throw error;
        }
    }

    // Get report statistics
    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total_reports,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_reports,
                COUNT(CASE WHEN status = 'reviewed' THEN 1 END) as reviewed_reports,
                COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_reports,
                COUNT(DISTINCT post_id) as reported_posts
            FROM post_reports
        `;
        
        try {
            const [rows] = await db.execute(query);
            return rows[0];
        } catch (error) {
            console.error('Error getting report stats:', error);
            throw error;
        }
    }

    // Get most reported posts
    static async getMostReported(limit = 10) {
        const query = `
            SELECT p.*, COUNT(pr.report_id) as report_count,
                   u.name as author_name
            FROM posts p
            INNER JOIN post_reports pr ON p.post_id = pr.post_id
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE pr.status = 'pending'
            GROUP BY p.post_id
            ORDER BY report_count DESC
            LIMIT ?
        `;
        
        try {
            const [rows] = await db.execute(query, [limit]);
            return rows;
        } catch (error) {
            console.error('Error getting most reported posts:', error);
            throw error;
        }
    }
}

module.exports = Report;
