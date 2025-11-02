const db = require('./config/database');

async function checkFieldNames() {
    try {
        console.log('\n🔍 Checking MySQL field names handling...\n');
        
        const [rows] = await db.execute(`
            SELECT p.post_id, 
                   u.name as user_name, 
                   u.role as user_role,
                   u.email as user_email
            FROM posts p 
            LEFT JOIN users u ON p.user_id = u.user_id
            LIMIT 1
        `);
        
        if (rows.length > 0) {
            console.log('✅ Query executed successfully');
            console.log('Field names returned by MySQL:');
            console.log(Object.keys(rows[0]));
            console.log('\nFirst row data:');
            console.log(rows[0]);
            
            // Check specific field
            console.log('\nChecking for user_role field:');
            console.log('rows[0].user_role =', rows[0].user_role);
            console.log('rows[0]["user_role"] =', rows[0]['user_role']);
            
            // Check all variations
            console.log('\nAll possible field name variations:');
            for (const key in rows[0]) {
                if (key.includes('role') || key.includes('Role')) {
                    console.log(`  ${key} = ${rows[0][key]}`);
                }
            }
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkFieldNames();
