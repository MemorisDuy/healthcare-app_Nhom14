-- =====================================================
-- COMMUNITY FEATURES DATABASE SCHEMA
-- Healthcare App - Community System
-- Tác giả: Nguyễn Ngọc Duy
-- =====================================================

-- Bảng posts (đã có sẵn, cần cập nhật)
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS status ENUM('pending', 'approved', 'rejected', 'deleted') DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS approved_by INT NULL,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT NULL,
ADD COLUMN IF NOT EXISTS tags VARCHAR(500) DEFAULT '',
ADD COLUMN IF NOT EXISTS likes_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS comments_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS report_count INT DEFAULT 0,
ADD INDEX idx_status (status),
ADD INDEX idx_approved_by (approved_by),
ADD INDEX idx_created_at (created_at),
ADD INDEX idx_likes_count (likes_count),
ADD INDEX idx_user_status (user_id, status);

-- Bảng comments (đã có sẵn, cần cập nhật)
ALTER TABLE comments 
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD INDEX idx_post_id (post_id),
ADD INDEX idx_user_id (user_id),
ADD INDEX idx_created_at (created_at);

-- Bảng post_likes (mới)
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
);

-- Bảng post_reports (mới)
CREATE TABLE IF NOT EXISTS post_reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    post_id INT NOT NULL,
    reported_by INT NOT NULL,
    reason VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('pending', 'reviewed', 'resolved') DEFAULT 'pending',
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
    FOREIGN KEY (reported_by) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_post_id (post_id),
    INDEX idx_reported_by (reported_by),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Bảng user_followers (mới)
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
);

-- Bảng messages (mới)
CREATE TABLE IF NOT EXISTS messages (
    message_id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NULL, -- NULL for public messages
    content TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_sender_id (sender_id),
    INDEX idx_receiver_id (receiver_id),
    INDEX idx_sent_at (sent_at),
    INDEX idx_is_read (is_read)
);

-- Bảng support_groups (mới)
CREATE TABLE IF NOT EXISTS support_groups (
    group_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL, -- e.g., 'diabetes', 'cancer', 'mental_health'
    is_public BOOLEAN DEFAULT TRUE,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    member_count INT DEFAULT 0,
    post_count INT DEFAULT 0,
    FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_category (category),
    INDEX idx_is_public (is_public),
    INDEX idx_created_by (created_by)
);

-- Bảng group_members (mới)
CREATE TABLE IF NOT EXISTS group_members (
    member_id INT AUTO_INCREMENT PRIMARY KEY,
    group_id INT NOT NULL,
    user_id INT NOT NULL,
    role ENUM('member', 'moderator', 'admin') DEFAULT 'member',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_group_user (group_id, user_id),
    FOREIGN KEY (group_id) REFERENCES support_groups(group_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_group_id (group_id),
    INDEX idx_user_id (user_id),
    INDEX idx_role (role)
);

-- Bảng group_posts (mới)
CREATE TABLE IF NOT EXISTS group_posts (
    post_id INT AUTO_INCREMENT PRIMARY KEY,
    group_id INT NOT NULL,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    image_url VARCHAR(500),
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'approved',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES support_groups(group_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_group_id (group_id),
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Cập nhật bảng users để thêm các trường cần thiết
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS verification_date TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS license_number VARCHAR(100) NULL,
ADD COLUMN IF NOT EXISTS last_login TIMESTAMP NULL,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500),
ADD COLUMN IF NOT EXISTS followers_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS following_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS posts_count INT DEFAULT 0,
ADD INDEX idx_is_verified (is_verified),
ADD INDEX idx_last_login (last_login);

-- Tạo trigger để cập nhật counts
DELIMITER //

-- Trigger cập nhật post counts
CREATE TRIGGER IF NOT EXISTS update_post_counts_after_insert
AFTER INSERT ON posts
FOR EACH ROW
BEGIN
    UPDATE users 
    SET posts_count = posts_count + 1 
    WHERE user_id = NEW.user_id;
END//

CREATE TRIGGER IF NOT EXISTS update_post_counts_after_delete
AFTER DELETE ON posts
FOR EACH ROW
BEGIN
    UPDATE users 
    SET posts_count = posts_count - 1 
    WHERE user_id = OLD.user_id;
END//

-- Trigger cập nhật follower counts
CREATE TRIGGER IF NOT EXISTS update_follower_counts_after_insert
AFTER INSERT ON user_followers
FOR EACH ROW
BEGIN
    UPDATE users 
    SET followers_count = followers_count + 1 
    WHERE user_id = NEW.following_id;
    
    UPDATE users 
    SET following_count = following_count + 1 
    WHERE user_id = NEW.follower_id;
END//

CREATE TRIGGER IF NOT EXISTS update_follower_counts_after_delete
AFTER DELETE ON user_followers
FOR EACH ROW
BEGIN
    UPDATE users 
    SET followers_count = followers_count - 1 
    WHERE user_id = OLD.following_id;
    
    UPDATE users 
    SET following_count = following_count - 1 
    WHERE user_id = OLD.follower_id;
END//

-- Trigger cập nhật like counts
CREATE TRIGGER IF NOT EXISTS update_like_counts_after_insert
AFTER INSERT ON post_likes
FOR EACH ROW
BEGIN
    UPDATE posts 
    SET likes_count = likes_count + 1 
    WHERE post_id = NEW.post_id;
END//

CREATE TRIGGER IF NOT EXISTS update_like_counts_after_delete
AFTER DELETE ON post_likes
FOR EACH ROW
BEGIN
    UPDATE posts 
    SET likes_count = likes_count - 1 
    WHERE post_id = OLD.post_id;
END//

-- Trigger cập nhật comment counts
CREATE TRIGGER IF NOT EXISTS update_comment_counts_after_insert
AFTER INSERT ON comments
FOR EACH ROW
BEGIN
    UPDATE posts 
    SET comments_count = comments_count + 1 
    WHERE post_id = NEW.post_id;
END//

CREATE TRIGGER IF NOT EXISTS update_comment_counts_after_delete
AFTER DELETE ON comments
FOR EACH ROW
BEGIN
    UPDATE posts 
    SET comments_count = comments_count - 1 
    WHERE post_id = OLD.post_id;
END//

-- Trigger cập nhật report counts
CREATE TRIGGER IF NOT EXISTS update_report_counts_after_insert
AFTER INSERT ON post_reports
FOR EACH ROW
BEGIN
    UPDATE posts 
    SET report_count = report_count + 1 
    WHERE post_id = NEW.post_id;
END//

CREATE TRIGGER IF NOT EXISTS update_report_counts_after_delete
AFTER DELETE ON post_reports
FOR EACH ROW
BEGIN
    UPDATE posts 
    SET report_count = report_count - 1 
    WHERE post_id = OLD.post_id;
END//

DELIMITER ;

-- Tạo indexes để tối ưu performance
CREATE INDEX IF NOT EXISTS idx_posts_user_status ON posts(user_id, status);
CREATE INDEX IF NOT EXISTS idx_posts_created_status ON posts(created_at, status);
CREATE INDEX IF NOT EXISTS idx_posts_likes_status ON posts(likes_count, status);
CREATE INDEX IF NOT EXISTS idx_comments_post_created ON comments(post_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_sender_receiver ON messages(sender_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_unread ON messages(receiver_id, is_read);
CREATE INDEX IF NOT EXISTS idx_user_followers_following ON user_followers(following_id, created_at);
CREATE INDEX IF NOT EXISTS idx_user_followers_follower ON user_followers(follower_id, created_at);

-- Insert sample data for testing
INSERT IGNORE INTO users (username, email, password, role, name, is_verified) VALUES
('admin', 'admin@healthcare.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8.8.8.8', 'admin', 'Quản trị viên', TRUE),
('doctor1', 'doctor1@healthcare.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8.8.8.8', 'doctor', 'Bác sĩ Nguyễn Văn A', TRUE),
('patient1', 'patient1@healthcare.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8.8.8.8', 'patient', 'Bệnh nhân Trần Thị B', FALSE);

-- Update verification for doctors
UPDATE users SET is_verified = TRUE, verification_date = NOW(), license_number = 'BS001' WHERE role = 'doctor';

COMMIT;

