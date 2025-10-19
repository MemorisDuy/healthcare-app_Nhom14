/**
 * Test script - Xem danh sách users
 */

require('dotenv').config();
const db = require('./config/database');

async function listUsers() {
    try {
        const [users] = await db.execute(
            'SELECT user_id, username, email, role, created_at FROM users ORDER BY created_at DESC'
        );
        
        console.log('\n📋 DANH SÁCH USERS:\n');
        console.log('ID\tUsername\tEmail\t\t\t\tRole\tCreated');
        console.log('='.repeat(80));
        
        users.forEach(user => {
            const date = new Date(user.created_at).toLocaleDateString('vi-VN');
            console.log(`${user.user_id}\t${user.username}\t\t${user.email}\t${user.role}\t${date}`);
        });
        
        console.log('\n✅ Total users:', users.length);
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error.message);
        process.exit(1);
    }
}

listUsers();
