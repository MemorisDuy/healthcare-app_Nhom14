const db = require('./config/database');

async function createMissingTables() {
    try {
        console.log('🔧 Tạo các table còn thiếu...\n');

        // 1. Tạo user_followers table
        console.log('📍 Tạo user_followers table...');
        await db.execute(`
            CREATE TABLE IF NOT EXISTS user_followers (
                follow_id INT AUTO_INCREMENT PRIMARY KEY,
                follower_id INT NOT NULL,
                following_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_follow (follower_id, following_id),
                FOREIGN KEY (follower_id) REFERENCES users(user_id) ON DELETE CASCADE,
                FOREIGN KEY (following_id) REFERENCES users(user_id) ON DELETE CASCADE,
                INDEX idx_follower_id (follower_id),
                INDEX idx_following_id (following_id),
                INDEX idx_created_at (created_at)
            )
        `);
        console.log('✅ user_followers table created\n');

        // 2. Tạo post_likes table
        console.log('📍 Tạo post_likes table...');
        await db.execute(`
            CREATE TABLE IF NOT EXISTS post_likes (
                like_id INT AUTO_INCREMENT PRIMARY KEY,
                post_id INT NOT NULL,
                user_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_post_user_like (post_id, user_id),
                FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
                INDEX idx_post_id (post_id),
                INDEX idx_user_id (user_id)
            )
        `);
        console.log('✅ post_likes table created\n');

        // 3. Tạo post_comments table (nếu chưa có)
        console.log('📍 Kiểm tra/cập nhật post_comments table...');
        await db.execute(`
            CREATE TABLE IF NOT EXISTS post_comments (
                comment_id INT AUTO_INCREMENT PRIMARY KEY,
                post_id INT NOT NULL,
                user_id INT NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
                INDEX idx_post_id (post_id),
                INDEX idx_user_id (user_id),
                INDEX idx_created_at (created_at)
            )
        `);
        console.log('✅ post_comments table created\n');

        // 4. Cập nhật posts table - thêm các cột nếu chưa có
        console.log('📍 Cập nhật posts table...');
        try {
            await db.execute(`
                ALTER TABLE posts 
                ADD COLUMN status ENUM('pending', 'approved', 'rejected', 'deleted') DEFAULT 'approved'
            `);
        } catch (e) {}
        
        try {
            await db.execute(`
                ALTER TABLE posts 
                ADD COLUMN likes_count INT DEFAULT 0
            `);
        } catch (e) {}
        
        try {
            await db.execute(`
                ALTER TABLE posts 
                ADD COLUMN comments_count INT DEFAULT 0
            `);
        } catch (e) {}
        
        console.log('✅ posts table updated\n');

        // 5. Tạo messages table (nếu chưa có)
        console.log('📍 Tạo messages table...');
        await db.execute(`
            CREATE TABLE IF NOT EXISTS messages (
                message_id INT AUTO_INCREMENT PRIMARY KEY,
                sender_id INT NOT NULL,
                receiver_id INT NOT NULL,
                content TEXT NOT NULL,
                is_read BOOLEAN DEFAULT FALSE,
                sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE,
                FOREIGN KEY (receiver_id) REFERENCES users(user_id) ON DELETE CASCADE,
                INDEX idx_sender_id (sender_id),
                INDEX idx_receiver_id (receiver_id),
                INDEX idx_sent_at (sent_at)
            )
        `);
        console.log('✅ messages table created\n');

        console.log('✨ Tất cả các table đã được tạo thành công!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error.message);
        process.exit(1);
    }
}

createMissingTables();
