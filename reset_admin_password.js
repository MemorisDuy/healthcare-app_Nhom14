/**
 * Reset Admin Password
 * Script để reset mật khẩu cho admin user
 */

const db = require('./config/database');
const bcrypt = require('bcrypt');

async function resetAdminPassword() {
    try {
        console.log('🔐 Resetting admin password...\n');
        
        const username = 'Admin247';
        const newPassword = 'Admin247';
        
        // Hash the password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        // Update the password
        const query = `
            UPDATE users
            SET password = ?
            WHERE username = ? AND role = 'admin'
        `;
        
        const [result] = await db.execute(query, [hashedPassword, username]);
        
        if (result.affectedRows > 0) {
            console.log('✅ Password reset successfully!');
            console.log(`   Username: ${username}`);
            console.log(`   New Password: ${newPassword}`);
            console.log('\n💡 You can now login with these credentials.');
        } else {
            console.log('❌ Admin user not found!');
        }
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error resetting password:', error);
        process.exit(1);
    }
}

resetAdminPassword();
