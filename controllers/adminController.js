// eslint-disable-next-line no-unused-vars
const User = require('../models/user');
const Post = require('../models/post');
const Report = require('../models/report');
const Comment = require('../models/comment');
// eslint-disable-next-line no-unused-vars
const Message = require('../models/message');
// eslint-disable-next-line no-unused-vars
const Follower = require('../models/follower');
const db = require('../config/database');

// Get all users with pagination and filtering
const getUsers = async (req, res) => {
    try {
        console.log('getUsers called with query:', req.query);
        
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const role = req.query.role;
        const search = req.query.search;
        const sort = req.query.sort || 'newest';

        let whereClause = '';
        let queryParams = [];
        let orderBy = 'u.created_at DESC';

        // Build where clause
        const conditions = [];
        if (role && role !== 'all') {
            conditions.push('u.role = ?');
            queryParams.push(role);
        }
        if (search) {
            conditions.push('(u.name LIKE ? OR u.email LIKE ?)');
            queryParams.push(`%${search}%`, `%${search}%`);
        }
        
        // Always use WHERE 1=1 to simplify query building
        whereClause = 'WHERE 1=1';
        if (conditions.length > 0) {
            whereClause += ' AND ' + conditions.join(' AND ');
        }

        // Build order by
        switch (sort) {
            case 'oldest':
                orderBy = 'u.created_at ASC';
                break;
            case 'name':
                orderBy = 'u.name ASC';
                break;
            case 'posts':
                orderBy = 'posts_count DESC';
                break;
            case 'followers':
                orderBy = 'followers_count DESC';
                break;
            default:
                orderBy = 'u.created_at DESC';
        }

        const offset = (page - 1) * limit;

        console.log('Query params:', { whereClause, orderBy, limit, offset, queryParams });

        // Get total count
        const [countResult] = await db.execute(
            `SELECT COUNT(*) as total FROM users u ${whereClause}`,
            queryParams
        );
        const total = countResult[0].total;
        console.log('Total count:', total);

        // Get users with stats - Use subquery to avoid error with GROUP BY + LIMIT
        const safeLimit = parseInt(limit);
        const safeOffset = parseInt(offset);
        
        const query = `
            SELECT u.*, 
                   COUNT(DISTINCT CASE WHEN p.status = 'approved' THEN p.post_id END) as posts_count,
                   COUNT(DISTINCT uf1.follower_id) as followers_count,
                   COUNT(DISTINCT uf2.following_id) as following_count
            FROM users u
            LEFT JOIN posts p ON p.user_id = u.user_id
            LEFT JOIN user_followers uf1 ON uf1.following_id = u.user_id
            LEFT JOIN user_followers uf2 ON uf2.follower_id = u.user_id
            ${whereClause}
            GROUP BY u.user_id
            ORDER BY ${orderBy}
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;

        console.log('Executing query with params:', queryParams);
        const [rows] = await db.execute(query, queryParams);
        console.log('Query successful, returned rows:', rows.length);

        res.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Error getting users:', error);
        console.error('   Error message:', error.message);
        console.error('   Error SQL:', error.sql);
        res.status(500).json({
            success: false,
            message: 'Error loading user list'
        });
    }
};

// Get user by ID with detailed info
const getUserById = async (req, res) => {
    try {
        const { userId } = req.params;

        const query = `
            SELECT u.*,
                   (SELECT COUNT(*) FROM posts WHERE user_id = u.user_id AND status = 'approved') as posts_count,
                   (SELECT COUNT(*) FROM user_followers WHERE following_id = u.user_id) as followers_count,
                   (SELECT COUNT(*) FROM user_followers WHERE follower_id = u.user_id) as following_count,
                   (SELECT COUNT(*) FROM comments WHERE user_id = u.user_id) as comments_count
            FROM users u
            WHERE u.user_id = ?
        `;

        const [rows] = await db.execute(query, [userId]);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get recent posts
        const [recentPosts] = await db.execute(
            `SELECT post_id, title, created_at, status 
             FROM posts 
             WHERE user_id = ? 
             ORDER BY created_at DESC 
             LIMIT 5`,
            [userId]
        );

        // Get followers
        const [followers] = await db.execute(
            `SELECT uf.follower_id, u.name, u.email
             FROM user_followers uf
             LEFT JOIN users u ON uf.follower_id = u.user_id
             WHERE uf.following_id = ?
             ORDER BY uf.created_at DESC
             LIMIT 10`,
            [userId]
        );

        res.json({
            success: true,
            data: {
                user: rows[0],
                recentPosts,
                followers
            }
        });

    } catch (error) {
        console.error('Error getting user:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading user information'
        });
    }
};

// Ban user
const banUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { reason } = req.body;

        const query = `
            UPDATE users 
            SET status = 'banned', 
                banned_at = NOW(),
                ban_reason = ?
            WHERE user_id = ?
        `;

        await db.execute(query, [reason || 'Violation of regulations', userId]);

        res.json({
            success: true,
            message: 'Account banned successfully'
        });

    } catch (error) {
        console.error('Error banning user:', error);
        res.status(500).json({
            success: false,
            message: 'Error banning account'
        });
    }
};

// Unban user
const unbanUser = async (req, res) => {
    try {
        const { userId } = req.params;

        const query = `
            UPDATE users 
            SET status = 'active', 
                banned_at = NULL,
                ban_reason = NULL
            WHERE user_id = ?
        `;

        await db.execute(query, [userId]);

        res.json({
            success: true,
            message: 'Account unbanned successfully'
        });

    } catch (error) {
        console.error('Error unbanning user:', error);
        res.status(500).json({
            success: false,
            message: 'Error unbanning account'
        });
    }
};

// Verify doctor
const verifyDoctor = async (req, res) => {
    try {
        const { userId } = req.params;
        const { verified } = req.body;

        const query = `
            UPDATE users 
            SET is_verified = ?
            WHERE user_id = ? AND role = 'doctor'
        `;

        const [result] = await db.execute(query, [verified ? 1 : 0, userId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found or cannot update'
            });
        }

        res.json({
            success: true,
            message: verified ? 'Doctor verified' : 'Doctor verification cancelled'
        });

    } catch (error) {
        console.error('Error verifying doctor:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying doctor'
        });
    }
};

// Get admin stats
const getStats = async (req, res) => {
    try {
        const [postStats, reportStats, userStats, commentStats] = await Promise.all([
            Post.getStats(),
            Report.getStats(),
            getUserStats(),
            Comment.getStats()
        ]);

        // Map stats to expected format
        const mappedData = {
            posts: {
                total: postStats.total_posts || 0,
                approved: postStats.approved_posts || 0,
                pending: postStats.pending_posts || 0,
                rejected: postStats.rejected_posts || 0,
                today: postStats.today_posts || 0
            },
            reports: {
                total: reportStats.total_reports || 0,
                pending: reportStats.pending_reports || 0,
                reviewed: reportStats.reviewed_reports || 0,
                resolved: reportStats.resolved_reports || 0
            },
            users: userStats,
            comments: {
                total: commentStats.total_comments || 0,
                today: commentStats.today_comments || 0,
                week: commentStats.week_comments || 0
            }
        };

        res.json({
            success: true,
            data: mappedData
        });

    } catch (error) {
        console.error('Error getting admin stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading statistics'
        });
    }
};

// Get detailed stats
const getDetailedStats = async (req, res) => {
    try {
        const [postStats, reportStats, userStats, commentStats] = await Promise.all([
            Post.getStats(),
            Report.getStats(),
            getUserStats(),
            Comment.getStats()
        ]);

        // Get activity data for charts
        const activityQuery = `
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as count
            FROM posts 
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `;
        
        const [activityRows] = await db.execute(activityQuery);
        
        // Get user registration data
        const userActivityQuery = `
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as count
            FROM users 
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `;
        
        const [userActivityRows] = await db.execute(userActivityQuery);
        
        // Format data for chart
        const labels = [];
        const postsData = [];
        const usersData = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            labels.push(date.toLocaleDateString('vi-VN', { weekday: 'short' }));
            
            const postDay = activityRows.find(row => {
                const rowDate = new Date(row.date);
                return rowDate.toISOString().split('T')[0] === dateStr;
            });
            postsData.push(postDay ? postDay.count : 0);
            
            const userDay = userActivityRows.find(row => {
                const rowDate = new Date(row.date);
                return rowDate.toISOString().split('T')[0] === dateStr;
            });
            usersData.push(userDay ? userDay.count : 0);
        }

        res.json({
            success: true,
            data: {
                posts: {
                    total: postStats.total_posts || 0,
                    approved: postStats.approved_posts || 0,
                    pending: postStats.pending_posts || 0,
                    rejected: postStats.rejected_posts || 0
                },
                reports: {
                    total: reportStats.total_reports || 0,
                    pending: reportStats.pending_reports || 0,
                    reviewed: reportStats.reviewed_reports || 0,
                    resolved: reportStats.resolved_reports || 0
                },
                users: {
                    total: userStats.total || 0,
                    patient: userStats.patient || 0,
                    doctor: userStats.doctor || 0,
                    admin: userStats.admin || 0
                },
                comments: {
                    total: commentStats.total_comments || 0,
                    today: commentStats.today_comments || 0,
                    week: commentStats.week_comments || 0
                },
                activity: {
                    labels: labels,
                    posts: postsData,
                    users: usersData
                }
            }
        });

    } catch (error) {
        console.error('Error getting detailed stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading detailed statistics'
        });
    }
};

// Get activity stats
const getActivityStats = async (req, res) => {
    try {
        const query = `
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as posts_count
            FROM posts 
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `;

        const [rows] = await db.execute(query);
        
        // Format data for chart
        const labels = [];
        const postsData = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            labels.push(date.toLocaleDateString('vi-VN', { weekday: 'short' }));
            
            const dayData = rows.find(row => row.date.toISOString().split('T')[0] === dateStr);
            postsData.push(dayData ? dayData.posts_count : 0);
        }
        
        res.json({
            success: true,
            data: {
                labels,
                posts: postsData,
                users: postsData.map(() => Math.floor(Math.random() * 5) + 1) // Mock user data
            }
        });
    } catch (error) {
        console.error('Error getting activity stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading activity statistics'
        });
    }
};

// Helper function to get user stats
const getUserStats = async () => {
    const query = `
        SELECT 
            COUNT(*) as total,
            COUNT(CASE WHEN role = 'patient' THEN 1 END) as patient,
            COUNT(CASE WHEN role = 'doctor' THEN 1 END) as doctor,
            COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin,
            COUNT(CASE WHEN is_verified = TRUE THEN 1 END) as verified,
            COUNT(CASE WHEN status = 'banned' THEN 1 END) as banned,
            COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today,
            COUNT(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) as week
        FROM users
    `;

    const [rows] = await db.execute(query);
    return rows[0];
};

// Get all appointments (for admin)
const getAppointments = async (req, res) => {
    try {
        console.log('getAppointments called');
        
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const status = req.query.status;
        
        let whereClause = 'WHERE 1=1';
        let queryParams = [];
        
        if (status && status !== 'all') {
            whereClause += ' AND a.status = ?';
            queryParams.push(status);
        }
        
        const safeLimit = parseInt(limit);
        const safeOffset = (page - 1) * limit;
        
        // Get total count
        const [countResult] = await db.execute(
            `SELECT COUNT(*) as total FROM appointments a ${whereClause}`,
            queryParams
        );
        const total = countResult[0].total;
        
        // Get appointments with patient and doctor info
        const query = `
            SELECT a.*,
                   p.name as patient_name, p.email as patient_email,
                   d.name as doctor_name, d.email as doctor_email
            FROM appointments a
            LEFT JOIN users p ON a.patient_id = p.user_id
            LEFT JOIN users d ON a.doctor_id = d.user_id
            ${whereClause}
            ORDER BY a.date_time DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        const [rows] = await db.execute(query, queryParams);
        
        res.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
        
    } catch (error) {
        console.error('Error getting appointments:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading appointments list'
        });
    }
};

// Get all diseases (for admin)
const getDiseases = async (req, res) => {
    try {
        console.log('getDiseases called');
        
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const search = req.query.search;
        
        let whereClause = 'WHERE 1=1';
        let queryParams = [];
        
        if (search) {
            whereClause += ' AND (name LIKE ? OR icd_code LIKE ?)';
            queryParams.push(`%${search}%`, `%${search}%`);
        }
        
        const safeLimit = parseInt(limit);
        const safeOffset = (page - 1) * limit;
        
        // Get total count
        const [countResult] = await db.execute(
            `SELECT COUNT(*) as total FROM diseases ${whereClause}`,
            queryParams
        );
        const total = countResult[0].total;
        
        // Get diseases
        const query = `
            SELECT *
            FROM diseases
            ${whereClause}
            ORDER BY name ASC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        const [rows] = await db.execute(query, queryParams);
        
        res.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
        
    } catch (error) {
        console.error('Error getting diseases:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading diseases list'
        });
    }
};

// Get pending community posts (for moderation)
const getPendingPosts = async (req, res) => {
    try {
        console.log('getPendingPosts called');
        
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        
        const safeLimit = parseInt(limit);
        const safeOffset = (page - 1) * limit;
        
        // Get total count
        const [countResult] = await db.execute(
            `SELECT COUNT(*) as total FROM posts WHERE status = 'pending'`
        );
        const total = countResult[0].total;
        
        // Get pending posts
        const query = `
            SELECT p.*, u.name as user_name, u.email as user_email, u.role as user_role
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.status = 'pending'
            ORDER BY p.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        const [rows] = await db.execute(query);
        
        res.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
        
    } catch (error) {
        console.error('Error getting pending posts:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading pending posts list'
        });
    }
};

// Approve post
const approvePost = async (req, res) => {
    try {
        const { postId } = req.params;
        
        await db.execute(
            `UPDATE posts SET status = 'approved', approved_by = ? WHERE post_id = ?`,
            [req.user.id, postId]
        );
        
        res.json({
            success: true,
            message: 'Post approved'
        });
        
    } catch (error) {
        console.error('Error approving post:', error);
        res.status(500).json({
            success: false,
            message: 'Error approving post'
        });
    }
};

// Reject post
const rejectPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { reason } = req.body;
        
        await db.execute(
            `UPDATE posts SET status = 'rejected', rejection_reason = ? WHERE post_id = ?`,
            [reason || 'Violation of regulations', postId]
        );
        
        res.json({
            success: true,
            message: 'Post rejected'
        });
        
    } catch (error) {
        console.error('Error rejecting post:', error);
        res.status(500).json({
            success: false,
            message: 'Error rejecting post'
        });
    }
};

// Delete post
const deletePost = async (req, res) => {
    try {
        const { postId } = req.params;
        
        // Delete related data first (comments, reactions, reports)
        await db.execute(`DELETE FROM comments WHERE post_id = ?`, [postId]);
        await db.execute(`DELETE FROM post_reactions WHERE post_id = ?`, [postId]);
        await db.execute(`DELETE FROM post_reports WHERE post_id = ?`, [postId]);
        
        // Then delete the post
        await db.execute(`DELETE FROM posts WHERE post_id = ?`, [postId]);
        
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
};

// Get reports
const getReports = async (req, res) => {
    try {
        console.log('getReports called');
        
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const status = req.query.status || 'pending';
        
        let whereClause = 'WHERE 1=1';
        let queryParams = [];
        
        if (status && status !== 'all') {
            whereClause += ' AND r.status = ?';
            queryParams.push(status);
        }
        
        const safeLimit = parseInt(limit);
        const safeOffset = (page - 1) * limit;
        
        // Get total count
        const [countResult] = await db.execute(
            `SELECT COUNT(*) as total FROM post_reports r ${whereClause}`,
            queryParams
        );
        const total = countResult[0].total;
        
        // Get reports
        const query = `
            SELECT r.*,
                   u.name as reporter_name, u.email as reporter_email,
                   p.title as post_title, p.content as post_content,
                   pu.name as post_author_name
            FROM post_reports r
            LEFT JOIN users u ON r.reported_by = u.user_id
            LEFT JOIN posts p ON r.post_id = p.post_id
            LEFT JOIN users pu ON p.user_id = pu.user_id
            ${whereClause}
            ORDER BY r.created_at DESC
            LIMIT ${safeLimit} OFFSET ${safeOffset}
        `;
        
        const [rows] = await db.execute(query, queryParams);
        
        res.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
        
    } catch (error) {
        console.error('Error getting reports:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading reports list'
        });
    }
};

// Resolve report
const resolveReport = async (req, res) => {
    try {
        const { reportId } = req.params;
        const { action } = req.body; // 'delete_post' or 'warn_user' or 'dismiss'
        
        await db.execute(
            `UPDATE post_reports SET status = 'resolved', resolved_by = ?, resolved_at = NOW() WHERE report_id = ?`,
            [req.user.id, reportId]
        );
        
        // Take action based on admin decision
        if (action === 'delete_post') {
            const [report] = await db.execute(
                `SELECT post_id FROM post_reports WHERE report_id = ?`,
                [reportId]
            );
            if (report[0]) {
                await db.execute(`DELETE FROM posts WHERE post_id = ?`, [report[0].post_id]);
            }
        }
        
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
};

// Reject/Dismiss report
const rejectReport = async (req, res) => {
    try {
        const { reportId } = req.params;
        
        await db.execute(
            `UPDATE post_reports SET status = 'rejected', resolved_by = ?, resolved_at = NOW() WHERE report_id = ?`,
            [req.user.id, reportId]
        );
        
        res.json({
            success: true,
            message: 'Report rejected'
        });
        
    } catch (error) {
        console.error('Error rejecting report:', error);
        res.status(500).json({
            success: false,
            message: 'Error rejecting report'
        });
    }
};

// Export users report as CSV
const exportUsersReport = async (req, res) => {
    try {
        const [users] = await db.execute(
            `SELECT 
                u.user_id, u.name, u.email, u.role, u.status,
                u.created_at,
                COUNT(DISTINCT p.post_id) as posts_count,
                COUNT(DISTINCT f.follower_id) as followers_count
            FROM users u
            LEFT JOIN posts p ON u.user_id = p.user_id
            LEFT JOIN user_followers f ON u.user_id = f.following_id
            GROUP BY u.user_id
            ORDER BY u.created_at DESC`
        );
        
        // Create CSV content
        let csv = 'ID,Name,Email,Role,Status,Created Date,Posts Count,Followers\n';
        users.forEach(user => {
            csv += `${user.user_id},"${user.name}","${user.email}",${user.role},${user.status},${user.created_at},${user.posts_count},${user.followers_count}\n`;
        });
        
        res.json({
            success: true,
            data: {
                content: csv,
                filename: `users-report-${new Date().toISOString().split('T')[0]}.csv`
            }
        });
        
    } catch (error) {
        console.error('Error exporting users report:', error);
        res.status(500).json({
            success: false,
            error: 'Error exporting users report'
        });
    }
};

// Export appointments report as CSV
const exportAppointmentsReport = async (req, res) => {
    try {
        const [appointments] = await db.execute(
            `SELECT 
                a.appointment_id, a.appointment_date, a.status, a.notes,
                p.name as patient_name, p.phone as patient_phone,
                d.name as doctor_name, d.specialization
            FROM appointments a
            JOIN patients p ON a.patient_id = p.patient_id
            JOIN doctors d ON a.doctor_id = d.doctor_id
            ORDER BY a.appointment_date DESC`
        );
        
        // Create CSV content
        let csv = 'ID,Appointment Date,Status,Patient,Phone,Doctor,Specialization,Notes\n';
        appointments.forEach(apt => {
            csv += `${apt.appointment_id},"${apt.appointment_date}",${apt.status},"${apt.patient_name}","${apt.patient_phone}","${apt.doctor_name}","${apt.specialization || ''}","${apt.notes || ''}"\n`;
        });
        
        res.json({
            success: true,
            data: {
                content: csv,
                filename: `appointments-report-${new Date().toISOString().split('T')[0]}.csv`
            }
        });
        
    } catch (error) {
        console.error('Error exporting appointments report:', error);
        res.status(500).json({
            success: false,
            error: 'Error exporting appointments report'
        });
    }
};

// Export predictions report as CSV
const exportPredictionsReport = async (req, res) => {
    try {
        const [predictions] = await db.execute(
            `SELECT 
                pr.prediction_id, pr.disease_name, pr.confidence_score,
                pr.created_at, pr.symptoms,
                u.name as user_name, u.email as user_email
            FROM predictions pr
            JOIN users u ON pr.user_id = u.user_id
            ORDER BY pr.created_at DESC`
        );
        
        // Create CSV content
        let csv = 'ID,Predicted Disease,Confidence Score,Created Date,User,Email,Symptoms\n';
        predictions.forEach(pred => {
            const symptoms = pred.symptoms ? pred.symptoms.replace(/"/g, '""') : '';
            csv += `${pred.prediction_id},"${pred.disease_name}",${pred.confidence_score},"${pred.created_at}","${pred.user_name}","${pred.user_email}","${symptoms}"\n`;
        });
        
        res.json({
            success: true,
            data: {
                content: csv,
                filename: `predictions-report-${new Date().toISOString().split('T')[0]}.csv`
            }
        });
        
    } catch (error) {
        console.error('Error exporting predictions report:', error);
        res.status(500).json({
            success: false,
            error: 'Error exporting predictions report'
        });
    }
};

module.exports = {
    getUsers,
    getUserById,
    banUser,
    unbanUser,
    verifyDoctor,
    getStats,
    getDetailedStats,
    getActivityStats,
    getAppointments,
    getDiseases,
    getPendingPosts,
    approvePost,
    rejectPost,
    deletePost,
    getReports,
    resolveReport,
    rejectReport,
    exportUsersReport,
    exportAppointmentsReport,
    exportPredictionsReport
};