/**
 * Add Admin Related Columns to Users Table
 */

const db = require('./config/database');

async function addAdminColumns() {
    try {
        console.log('🔧 Adding admin-related columns to users table...\n');
        
        const alterations = [
            {
                name: 'status',
                sql: `ALTER TABLE users ADD COLUMN status ENUM('active', 'banned', 'inactive') DEFAULT 'active'`,
                description: 'Add status column (active/banned/inactive)'
            },
            {
                name: 'banned_at',
                sql: `ALTER TABLE users ADD COLUMN banned_at TIMESTAMP NULL DEFAULT NULL`,
                description: 'Add banned_at timestamp'
            },
            {
                name: 'ban_reason',
                sql: `ALTER TABLE users ADD COLUMN ban_reason VARCHAR(500) NULL DEFAULT NULL`,
                description: 'Add ban_reason column'
            },
            {
                name: 'is_verified',
                sql: `ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE`,
                description: 'Add is_verified column for doctors'
            }
        ];
        
        for (const alteration of alterations) {
            try {
                console.log(`⏳ ${alteration.description}...`);
                await db.execute(alteration.sql);
                console.log(`✅ ${alteration.name} added successfully\n`);
            } catch (error) {
                if (error.code === 'ER_DUP_FIELDNAME') {
                    console.log(`ℹ️  ${alteration.name} already exists, skipping\n`);
                } else {
                    console.error(`❌ Error adding ${alteration.name}:`, error.message, '\n');
                }
            }
        }
        
        console.log('🎉 All alterations completed!');
        
        // Verify changes
        console.log('\n🔍 Verifying changes...\n');
        const [rows] = await db.execute(`DESCRIBE users`);
        
        console.log('Updated users table structure:');
        console.log('Column Name'.padEnd(25), 'Type'.padEnd(40));
        console.log('-'.repeat(65));
        
        rows.forEach(row => {
            console.log(row.Field.padEnd(25), row.Type.padEnd(40));
        });
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Fatal error:', error);
        process.exit(1);
    }
}

addAdminColumns();
