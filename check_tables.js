const db = require('./config/database');

async function checkTables() {
    try {
        const [result] = await db.execute(`
            SELECT TABLE_NAME FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'healthcare_db' 
            AND TABLE_NAME IN ('comments', 'post_comments', 'posts', 'post_likes')
        `);
        
        console.log('Existing tables:');
        result.forEach(r => console.log(' -', r.TABLE_NAME));
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkTables();
