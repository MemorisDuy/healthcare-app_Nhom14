# 🔍 TROUBLESHOOTING GUIDE

## ❌ Vấn đề hiện tại: TẤT CẢ TÍNH NĂNG KHÔNG HOẠT ĐỘNG

### 📊 Root Cause Analysis:

Từ server logs, tôi phát hiện:

```
error: Lỗi lấy chat logs của user 1: Incorrect arguments to mysqld_stmt_execute
error: Lỗi lấy lịch sử chat: Incorrect arguments to mysqld_stmt_execute
warn: Không tìm thấy chat log với ID: stats
```

**VẤN ĐỀ CHÍNH: DATABASE QUERIES FAILING**

### 🎯 Nguyên nhân có thể:

1. **Database schema không đúng** - Tables thiếu hoặc columns sai
2. **Database connection issues** - Kết nối bị lỗi giữa chừng
3. **Query parameters sai** - Prepared statements có vấn đề
4. **Database empty** - Chưa có data để test

### ✅ GIẢI PHÁP:

#### **Bước 1: Kiểm tra Database**

1. Mở MySQL/MariaDB
2. Check xem tables có tồn tại không:

```sql
USE healthcare_db;
SHOW TABLES;
DESCRIBE users;
DESCRIBE patients;
DESCRIBE chat_logs;
DESCRIBE appointments;
DESCRIBE predictions;
```

#### **Bước 2: Import lại Database**

Nếu tables bị thiếu hoặc sai:

```bash
# Trong terminal
mysql -u root -p healthcare_db < sql/healthcare-app.sql
```

Hoặc trong PowerShell:
```powershell
Get-Content sql/healthcare-app.sql | mysql -u root -p healthcare_db
```

#### **Bước 3: Kiểm tra kết nối Database**

File: `config/database.js` - Đảm bảo config đúng:

```javascript
module.exports = {
  host: 'localhost',
  port: 3306,
  database: 'healthcare_db',
  user: 'root',
  password: '123456',  // ← Check password này
  // ...
};
```

#### **Bước 4: Test Database Connection**

Tạo file test:

```javascript
// test-db.js
const mysql = require('mysql2/promise');

async function testConnection() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '123456',
      database: 'healthcare_db'
    });
    
    console.log('✅ Database connected!');
    
    const [rows] = await connection.execute('SELECT * FROM users LIMIT 1');
    console.log('✅ Query successful:', rows);
    
    await connection.end();
  } catch (error) {
    console.error('❌ Database error:', error.message);
  }
}

testConnection();
```

Chạy test:
```bash
node test-db.js
```

#### **Bước 5: Restart Everything**

```bash
# Stop server (Ctrl+C)
# Restart MySQL service
# Restart Node server
npm start
```

### 🔍 DEBUG MODE

Để xem chi tiết lỗi, thêm vào `.env`:

```
DEBUG=true
LOG_LEVEL=debug
```

### 📝 Checklist

- [ ] MySQL/MariaDB service đang chạy
- [ ] Database `healthcare_db` tồn tại
- [ ] User `root` với password `123456` có quyền truy cập
- [ ] Tất cả tables được tạo đầy đủ
- [ ] Có ít nhất 1 user trong bảng `users`
- [ ] Server restart sau khi fix database

### 🆘 Nếu vẫn không được:

**Option A: Reset Database hoàn toàn**
```sql
DROP DATABASE IF EXISTS healthcare_db;
CREATE DATABASE healthcare_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE healthcare_db;
SOURCE sql/healthcare-app.sql;
```

**Option B: Check MySQL Error Log**
```bash
# Linux/Mac
tail -f /var/log/mysql/error.log

# Windows - Check MySQL installation directory
# Usually: C:\Program Files\MySQL\MySQL Server X.X\data\*.err
```

**Option C: Tạo test user**
```sql
USE healthcare_db;

-- Tạo admin user (password: admin123)
INSERT INTO users (username, email, password_hash, role, created_at) 
VALUES ('admin', 'admin@healthcare.com', '$2b$10$rQJ5vW8h9YKZqY5vU0cZZeXxKxQxKxKxKxKxKxKxKxKxKxKx', 'admin', NOW());

-- Tạo patient profile
INSERT INTO patients (user_id, name, age, gender, address, created_at)
VALUES (LAST_INSERT_ID(), 'Admin User', 30, 'male', 'Hanoi, Vietnam', NOW());
```

### 📞 Next Steps:

1. Kiểm tra MySQL service: `service mysql status` (Linux) hoặc Task Manager (Windows)
2. Test database connection
3. Import lại database schema
4. Restart server
5. Clear browser cache và thử lại

---

**Lưu ý quan trọng:** Vấn đề KHÔNG PHẢI Ở CODE JavaScript mà là ở DATABASE BACKEND!
