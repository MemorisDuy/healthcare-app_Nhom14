#!/usr/bin/env python3
"""
Fix posts table status column
"""
import mysql.connector

def fix_posts_status():
    try:
        # Connect to database
        conn = mysql.connector.connect(
            host='localhost',
            user='root',
            password='240704',
            database='healthcare_db'
        )
        cursor = conn.cursor()
        
        print("📝 Checking posts table structure...")
        cursor.execute("DESCRIBE posts")
        columns = cursor.fetchall()
        
        print("\n📋 Current columns in posts table:")
        status_col = None
        for col in columns:
            print(f"  - {col[0]}: {col[1]}")
            if col[0] == 'status':
                status_col = col[1]
        
        # Check if status column exists and its type
        if status_col:
            print(f"\n✅ status column exists with type: {status_col}")
            
            # If it's not ENUM, convert it
            if 'ENUM' not in status_col.upper():
                print("\n⚠️  status column is not ENUM, converting...")
                cursor.execute("""
                    ALTER TABLE posts 
                    MODIFY status ENUM('pending', 'approved', 'rejected', 'deleted') DEFAULT 'pending'
                """)
                print("✅ Converted status column to ENUM")
            else:
                print("✅ status column is already ENUM")
        else:
            print("\n❌ status column does not exist, adding...")
            cursor.execute("""
                ALTER TABLE posts 
                ADD COLUMN status ENUM('pending', 'approved', 'rejected', 'deleted') DEFAULT 'pending'
            """)
            print("✅ Added status column")
        
        conn.commit()
        print("\n✅ Posts table fixed successfully!")
        cursor.close()
        conn.close()
        
    except mysql.connector.Error as err:
        print(f"\n❌ Database error: {err}")
        return False
    except Exception as e:
        print(f"\n❌ Error: {e}")
        return False
    
    return True

if __name__ == "__main__":
    fix_posts_status()
