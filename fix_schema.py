#!/usr/bin/env python3
"""
Fix database schema by adding missing columns
"""
import mysql.connector
import sys

def fix_database():
    try:
        # Connect to database
        conn = mysql.connector.connect(
            host='localhost',
            user='root',
            password='',
            database='healthcare'
        )
        cursor = conn.cursor()
        
        # Check and add is_verified column to users table
        print("📝 Checking users table...")
        cursor.execute("DESCRIBE users")
        columns = [col[0] for col in cursor.fetchall()]
        
        if 'is_verified' not in columns:
            print("❌ Adding is_verified column to users...")
            cursor.execute("ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE")
            print("✅ Added is_verified column")
        else:
            print("✅ is_verified column already exists")
        
        # Check if posts table has tags column
        print("\n📝 Checking posts table...")
        cursor.execute("DESCRIBE posts")
        columns = [col[0] for col in cursor.fetchall()]
        
        if 'tags' not in columns:
            print("❌ Adding tags column to posts...")
            cursor.execute("ALTER TABLE posts ADD COLUMN tags VARCHAR(500)")
            print("✅ Added tags column")
        else:
            print("✅ tags column already exists")
        
        # Also check for user_role in users
        if 'user_role' not in columns:
            print("ℹ️  Note: user_role will be queried as role from users table")
        
        conn.commit()
        print("\n✅ Database schema updated successfully!")
        
    except mysql.connector.Error as err:
        print(f"❌ Database error: {err}")
        sys.exit(1)
    finally:
        if conn.is_connected():
            cursor.close()
            conn.close()

if __name__ == '__main__':
    fix_database()
