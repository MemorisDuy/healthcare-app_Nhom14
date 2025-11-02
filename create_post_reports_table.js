/**
 * Create Post Reports Table
 */

const db = require('./config/database');

async function createPostReportsTable() {
    try {
        console.log('🔧 Creating post_reports table...\n');
        
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS post_reports (
                report_id INT AUTO_INCREMENT PRIMARY KEY,
                post_id INT NOT NULL,
                reported_by INT NOT NULL,
                reason VARCHAR(255) NOT NULL,
                description TEXT,
                status ENUM('pending', 'reviewed', 'resolved') DEFAULT 'pending',
                admin_notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                reviewed_at TIMESTAMP NULL DEFAULT NULL,
                FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
                FOREIGN KEY (reported_by) REFERENCES users(user_id) ON DELETE CASCADE,
                INDEX idx_post_id (post_id),
                INDEX idx_status (status),
                INDEX idx_created_at (created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `;
        
        await db.execute(createTableSQL);
        console.log('✅ post_reports table created successfully!\n');
        
        // Verify table structure
        console.log('🔍 Verifying table structure...\n');
        const [rows] = await db.execute(`DESCRIBE post_reports`);
        
        console.log('post_reports table structure:');
        console.log('Column Name'.padEnd(20), 'Type'.padEnd(40), 'Null', 'Key');
        console.log('-'.repeat(80));
        
        rows.forEach(row => {
            console.log(
                row.Field.padEnd(20),
                row.Type.padEnd(40),
                row.Null.padEnd(5),
                row.Key
            );
        });
        
        console.log('\n🎉 Done!');
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error creating post_reports table:', error);
        process.exit(1);
    }
}

createPostReportsTable();
