/**
 * TEST DATABASE CONNECTION
 * Script để test kết nối và kiểm tra database
 */

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function testDatabase() {
    console.log('='.repeat(60));
    console.log('HEALTHCARE APP - DATABASE TEST');
    console.log('='.repeat(60));
    
    try {
        // Test 1: Connect to MySQL
        console.log('\n[1/5] Testing MySQL connection...');
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 3306,
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASS || '123456'
        });
        console.log('✅ MySQL connection successful');
        
        // Test 2: Check if database exists
        console.log('\n[2/5] Checking if database exists...');
        const [databases] = await connection.execute(
            "SHOW DATABASES LIKE 'healthcare_db'"
        );
        
        if (databases.length === 0) {
            console.log('❌ Database healthcare_db NOT FOUND');
            console.log('→ Please create database: CREATE DATABASE healthcare_db;');
            await connection.end();
            return;
        }
        console.log('✅ Database healthcare_db exists');
        
        // Test 3: Use database
        console.log('\n[3/5] Connecting to healthcare_db...');
        await connection.changeUser({
            database: process.env.DB_NAME || 'healthcare_db'
        });
        console.log('✅ Connected to healthcare_db');
        
        // Test 4: Check tables
        console.log('\n[4/5] Checking tables...');
        const [tables] = await connection.execute('SHOW TABLES');
        
        if (tables.length === 0) {
            console.log('❌ NO TABLES FOUND');
            console.log('→ Please import schema: mysql -u root -p healthcare_db < sql/healthcare-app.sql');
            await connection.end();
            return;
        }
        
        console.log(`✅ Found ${tables.length} tables:`);
        tables.forEach(row => {
            const tableName = Object.values(row)[0];
            console.log(`   - ${tableName}`);
        });
        
        // Test 5: Check data
        console.log('\n[5/5] Checking data...');
        
        // Check users
        const [users] = await connection.execute('SELECT COUNT(*) as count FROM users');
        console.log(`   Users: ${users[0].count} records`);
        
        if (users[0].count === 0) {
            console.log('   ⚠️ No users found - you need to create at least one user');
        }
        
        // Check patients
        try {
            const [patients] = await connection.execute('SELECT COUNT(*) as count FROM patients');
            console.log(`   Patients: ${patients[0].count} records`);
        } catch (e) {
            console.log(`   ❌ Patients table error: ${e.message}`);
        }
        
        // Check appointments
        try {
            const [appointments] = await connection.execute('SELECT COUNT(*) as count FROM appointments');
            console.log(`   Appointments: ${appointments[0].count} records`);
        } catch (e) {
            console.log(`   ❌ Appointments table error: ${e.message}`);
        }
        
        // Check predictions
        try {
            const [predictions] = await connection.execute('SELECT COUNT(*) as count FROM predictions');
            console.log(`   Predictions: ${predictions[0].count} records`);
        } catch (e) {
            console.log(`   ❌ Predictions table error: ${e.message}`);
        }
        
        // Check chat_logs
        try {
            const [chats] = await connection.execute('SELECT COUNT(*) as count FROM chat_logs');
            console.log(`   Chat logs: ${chats[0].count} records`);
        } catch (e) {
            console.log(`   ❌ Chat logs table error: ${e.message}`);
        }
        
        console.log('\n' + '='.repeat(60));
        console.log('TEST SUMMARY');
        console.log('='.repeat(60));
        
        if (users[0].count > 0) {
            console.log('✅ Database is ready to use!');
            console.log('→ You can start the server: npm start');
        } else {
            console.log('⚠️ Database needs initial data');
            console.log('→ Create a user first or import sample data');
        }
        
        await connection.end();
        
    } catch (error) {
        console.error('\n❌ DATABASE ERROR:', error.message);
        console.error('\nDetails:', error);
        
        console.log('\n' + '='.repeat(60));
        console.log('TROUBLESHOOTING TIPS:');
        console.log('='.repeat(60));
        console.log('1. Check MySQL service is running');
        console.log('2. Verify credentials in .env file:');
        console.log(`   DB_HOST=${process.env.DB_HOST || 'localhost'}`);
        console.log(`   DB_USER=${process.env.DB_USER || 'root'}`);
        console.log(`   DB_PASS=${process.env.DB_PASS ? '***' : 'NOT SET'}`);
        console.log('3. Create database if not exists:');
        console.log('   CREATE DATABASE healthcare_db;');
        console.log('4. Import schema:');
        console.log('   mysql -u root -p healthcare_db < sql/healthcare-app.sql');
    }
}

// Run test
testDatabase();
