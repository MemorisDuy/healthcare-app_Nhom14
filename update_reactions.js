const db = require('./config/database');

async function updateReactionsSchema() {
    try {
        console.log('🔄 Updating reaction_type column in post_likes table...\n');

        // Step 1: Check if column exists
        console.log('📍 Checking current schema...');
        const [columns] = await db.execute(`
            SELECT COLUMN_TYPE 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'post_likes' 
            AND COLUMN_NAME = 'reaction_type'
        `);

        if (columns.length === 0) {
            console.log('⚠️  reaction_type column does not exist. Adding it...');
            await db.execute(`
                ALTER TABLE post_likes 
                ADD COLUMN reaction_type ENUM('like', 'love', 'haha', 'wow', 'sad', 'angry') DEFAULT 'like'
            `);
            console.log('✅ Column added successfully\n');
        } else {
            console.log('📋 Current ENUM values:', columns[0].COLUMN_TYPE);
            
            // Step 2: Update existing records to valid values first
            console.log('\n📍 Updating existing records...');
            try {
                await db.execute(`
                    UPDATE post_likes 
                    SET reaction_type = 'like' 
                    WHERE reaction_type NOT IN ('like', 'love', 'haha', 'wow', 'sad', 'angry') 
                    OR reaction_type IS NULL
                `);
                console.log('✅ Existing records updated\n');
            } catch (err) {
                console.log('⚠️  Could not update existing records (might not exist):', err.message);
            }

            // Step 3: Modify the column to new ENUM
            console.log('📍 Modifying column to new ENUM values...');
            await db.execute(`
                ALTER TABLE post_likes 
                MODIFY COLUMN reaction_type ENUM('like', 'love', 'haha', 'wow', 'sad', 'angry') DEFAULT 'like'
            `);
            console.log('✅ Column modified successfully\n');
        }

        // Step 4: Verify the update
        console.log('📍 Verifying update...');
        const [newColumns] = await db.execute(`
            SELECT COLUMN_TYPE, COLUMN_DEFAULT
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'post_likes' 
            AND COLUMN_NAME = 'reaction_type'
        `);

        if (newColumns.length > 0) {
            console.log('✅ Verification successful!');
            console.log('   New ENUM values:', newColumns[0].COLUMN_TYPE);
            console.log('   Default value:', newColumns[0].COLUMN_DEFAULT);
            console.log('\n🎉 Database updated successfully!');
            console.log('   You can now use all reaction types: like, love, haha, wow, sad, angry\n');
        } else {
            console.log('❌ Verification failed - column not found');
        }

        process.exit(0);
    } catch (error) {
        console.error('❌ Error updating reactions schema:', error);
        console.error('   Details:', error.message);
        
        if (error.code === 'ER_WARN_FIELD_RESOLVED') {
            console.log('\n⚠️  Warning: Some existing data might not match new ENUM values.');
            console.log('   Please update existing records manually before running this script.\n');
        }
        
        process.exit(1);
    }
}

// Run the update
updateReactionsSchema();

