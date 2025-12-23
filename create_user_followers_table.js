/**
 * Create User Followers Table
 */

const db = require('./config/database');

async function createUserFollowersTable() {
    try {
        console.log('🔧 Creating user_followers table...\n');
        
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS user_followers (
                follower_id INT NOT NULL,
                following_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (follower_id, following_id),
                FOREIGN KEY (follower_id) REFERENCES users(user_id) ON DELETE CASCADE,
                FOREIGN KEY (following_id) REFERENCES users(user_id) ON DELETE CASCADE,
                INDEX idx_follower (follower_id),
                INDEX idx_following (following_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `;
        
        await db.execute(createTableSQL);
        console.log('✅ user_followers table created successfully!\n');
        
        // Verify table structure
        console.log('🔍 Verifying table structure...\n');
        const [rows] = await db.execute(`DESCRIBE user_followers`);
        
        console.log('user_followers table structure:');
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
        console.error('❌ Error creating user_followers table:', error);
        process.exit(1);
    }
}

createUserFollowersTable();
