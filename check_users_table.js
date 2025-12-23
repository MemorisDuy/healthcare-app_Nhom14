/**
 * Check Users Table Structure
 */

const db = require('./config/database');

async function checkUsersTable() {
    try {
        console.log('🔍 Checking users table structure...\n');
        
        const query = `DESCRIBE users`;
        
        const [rows] = await db.execute(query);
        
        console.log('✅ Users table structure:\n');
        console.log('Column Name'.padEnd(25), 'Type'.padEnd(20), 'Null', 'Key', 'Default', 'Extra');
        console.log('-'.repeat(100));
        
        rows.forEach(row => {
            console.log(
                row.Field.padEnd(25),
                row.Type.padEnd(20),
                row.Null.padEnd(5),
                row.Key.padEnd(4),
                (row.Default || 'NULL').padEnd(10),
                row.Extra || ''
            );
        });
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error checking users table:', error);
        process.exit(1);
    }
}

checkUsersTable();
