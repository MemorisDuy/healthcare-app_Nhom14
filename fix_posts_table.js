const mysql = require('mysql2/promise');

async function fixPostsTable() {
    let connection;
    try {
        // Connect to database
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '240704',
            database: 'healthcare_db'
        });

        console.log('📝 Checking posts table structure...');
        
        // Check current schema
        const [columns] = await connection.execute('DESCRIBE posts');
        console.log('\n📋 Current columns in posts table:');
        columns.forEach(col => {
            console.log(`  - ${col.Field}: ${col.Type}`);
        });

        // Find status column
        const statusCol = columns.find(col => col.Field === 'status');
        
        if (!statusCol) {
            console.log('\n❌ status column does not exist, adding...');
            await connection.execute(`
                ALTER TABLE posts 
                ADD COLUMN status ENUM('pending', 'approved', 'rejected', 'deleted') DEFAULT 'pending'
            `);
            console.log('✅ Added status column');
        } else {
            console.log(`\n✅ status column exists with type: ${statusCol.Type}`);
            
            // If it doesn't have 'pending', convert it
            if (!statusCol.Type.includes('pending')) {
                console.log('\n⚠️  status column missing "pending" value, converting...');
                await connection.execute(`
                    ALTER TABLE posts 
                    MODIFY status ENUM('pending', 'approved', 'rejected', 'deleted', 'active') DEFAULT 'pending'
                `);
                console.log('✅ Updated status column to include all values');
            } else {
                console.log('✅ status column already has "pending"');
            }
        }

        console.log('\n✅ Posts table fixed successfully!');
        
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

fixPostsTable();
