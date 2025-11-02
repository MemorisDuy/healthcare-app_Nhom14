const db = require('./config/database');

async function debugPosts() {
    try {
        console.log('\n🔍 Checking posts and user roles...\n');
        
        const [posts] = await db.execute(`
            SELECT p.post_id, p.user_id, u.name as user_name, u.username, u.role as user_role
            FROM posts p 
            LEFT JOIN users u ON p.user_id = u.user_id 
            LIMIT 5
        `);
        
        console.log('Total posts:', posts.length);
        console.log('\nPosts with user_role:');
        posts.forEach((post, idx) => {
            console.log(`\n${idx + 1}. Post ID: ${post.post_id}`);
            console.log(`   User ID: ${post.user_id}`);
            console.log(`   User Name: ${post.user_name}`);
            console.log(`   Username: ${post.username}`);
            console.log(`   Role: ${post.user_role}`);
        });
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

debugPosts();
