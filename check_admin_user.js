/**
 * Check Admin User in Database
 */

const db = require('./config/database');

async function checkAdminUser() {
    try {
        console.log('🔍 Checking for admin users in database...\n');
        
        const query = `
            SELECT user_id, username, name, email, role, created_at
            FROM users
            WHERE role = 'admin'
            ORDER BY created_at DESC
        `;
        
        const [rows] = await db.execute(query);
        
        if (rows.length === 0) {
            console.log('❌ No admin users found!');
            console.log('\n💡 Suggestion: Create an admin user first.');
            return;
        }
        
        console.log(`✅ Found ${rows.length} admin user(s):\n`);
        
        rows.forEach((user, index) => {
            console.log(`Admin ${index + 1}:`);
            console.log(`  - User ID: ${user.user_id}`);
            console.log(`  - Username: ${user.username}`);
            console.log(`  - Name: ${user.name}`);
            console.log(`  - Email: ${user.email}`);
            console.log(`  - Created: ${user.created_at}`);
            console.log('');
        });
        
        // Also check for users with admin-like usernames
        console.log('\n🔍 Checking for users with admin-like usernames...\n');
        
        const adminLikeQuery = `
            SELECT user_id, username, name, email, role
            FROM users
            WHERE username LIKE '%admin%' OR username LIKE '%Admin%'
            ORDER BY created_at DESC
            LIMIT 5
        `;
        
        const [adminLikeRows] = await db.execute(adminLikeQuery);
        
        if (adminLikeRows.length > 0) {
            console.log(`Found ${adminLikeRows.length} user(s) with admin-like usernames:\n`);
            adminLikeRows.forEach((user, index) => {
                console.log(`User ${index + 1}:`);
                console.log(`  - Username: ${user.username}`);
                console.log(`  - Name: ${user.name}`);
                console.log(`  - Role: ${user.role}`);
                console.log('');
            });
        }
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error checking admin user:', error);
        process.exit(1);
    }
}

checkAdminUser();
