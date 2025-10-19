# 🚀 Hướng dẫn cài đặt nhanh Healthcare App

## ⚡ Cài đặt trong 5 phút

### 1. Chuẩn bị môi trường
```bash
# Kiểm tra Node.js (cần >= 14.0.0)
node --version

# Kiểm tra MySQL (cần >= 5.7)
mysql --version
```

### 2. Clone và cài đặt
```bash
# Clone repository
git clone <repository-url>
cd healthcare-app

# Cài đặt dependencies
npm install
```

### 3. Cấu hình Database
```bash
# Tạo database
mysql -u root -p
CREATE DATABASE healthcare_db;
exit

# Import schema và data mẫu
mysql -u root -p healthcare_db < sql/healthcare-app.sql
```

### 4. Tạo file .env
Tạo file `.env` trong thư mục gốc với nội dung:

```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASS=240704
DB_NAME=healthcare_db

# JWT
JWT_SECRET=healthcare_app_super_secret_key_2024

# Email (Gmail SMTP)
EMAIL_USER=nguyenngocduy0358591058@gmail.com
EMAIL_PASS=gzci bnym hoji ixkb

# API Keys
GEMINI_API_KEY=AIzaSyCe-hID7G0JiK4zgpzFRFuDU1LWUP8Ai0g
GOOGLE_CLIENT_ID=714224722257-i9u78ufvka1cbnlb06qfncbpoqmeiriq.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
OPENFDA_API_KEY=CNqQzLh62aiKqcSSDYybaxFXw8PyCCieHshKX8GT

# Server
PORT=3000
NODE_ENV=development
```

### 5. Chạy ứng dụng
```bash
# Development mode
npm run dev

# Hoặc production mode
npm start
```

### 6. Truy cập ứng dụng
Mở trình duyệt và truy cập: `http://localhost:3000`

## 🧪 Test nhanh

### Tài khoản mẫu
- **Admin**: username: `admin`, password: `admin123`
- **Patient**: username: `patient1`, password: `patient123`
- **Doctor**: username: `doctor1`, password: `doctor123`

### Test các tính năng
1. **Đăng nhập** → `http://localhost:3000`
2. **Dự đoán bệnh** → Nhập triệu chứng: "headache fever"
3. **Chatbot** → Hỏi: "Làm gì khi bị sốt?"
4. **Tra cứu thuốc** → Tìm: "aspirin"
5. **Đặt lịch hẹn** → Chọn bác sĩ và thời gian

## 🔧 Troubleshooting

### Lỗi kết nối Database
```bash
# Kiểm tra MySQL đang chạy
sudo service mysql status

# Khởi động MySQL
sudo service mysql start
```

### Lỗi port đã được sử dụng
```bash
# Tìm process đang dùng port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

### Lỗi dependencies
```bash
# Xóa node_modules và cài lại
rm -rf node_modules package-lock.json
npm install
```

### Lỗi API keys
- Kiểm tra file `.env` có đúng format không
- Đảm bảo các API keys còn hiệu lực
- Kiểm tra kết nối internet

## 📱 Test trên mobile

Ứng dụng responsive, có thể test trên mobile:
1. Kết nối điện thoại cùng WiFi với máy tính
2. Tìm IP của máy tính: `ipconfig` (Windows) hoặc `ifconfig` (Mac/Linux)
3. Truy cập: `http://<IP>:3000` từ điện thoại

## 🎯 Các tính năng chính để demo

### 1. Dự đoán bệnh
- Nhập triệu chứng: "headache fever cough"
- Xem kết quả dự đoán với confidence score
- Lưu vào lịch sử

### 2. Chatbot AI
- Hỏi: "Triệu chứng của cảm cúm là gì?"
- Nhận phản hồi thông minh từ Gemini AI
- Lưu lịch sử chat

### 3. Tra cứu thuốc
- Tìm kiếm: "paracetamol"
- Xem thông tin chi tiết, tác dụng phụ
- Kiểm tra tương tác thuốc

### 4. Quản lý lịch hẹn
- Đặt lịch hẹn với bác sĩ
- Nhận email xác nhận
- Đồng bộ Google Calendar

### 5. Dashboard Admin
- Xem thống kê tổng hợp
- Quản lý users, patients, doctors
- Xuất báo cáo CSV

## 📊 Monitoring

### Logs
```bash
# Xem logs real-time
tail -f logs/app.log

# Xem logs lỗi
tail -f logs/error.log
```

### Database
```sql
-- Kiểm tra số lượng records
SELECT 
  (SELECT COUNT(*) FROM users) as total_users,
  (SELECT COUNT(*) FROM patients) as total_patients,
  (SELECT COUNT(*) FROM appointments) as total_appointments,
  (SELECT COUNT(*) FROM predictions) as total_predictions;
```

## 🚀 Production Deployment

### 1. Cấu hình Production
```env
NODE_ENV=production
PORT=3000
# Cập nhật database credentials
# Cập nhật API keys production
```

### 2. Build và Deploy
```bash
# Install PM2
npm install -g pm2

# Start với PM2
pm2 start server.js --name healthcare-app

# Save PM2 config
pm2 save
pm2 startup
```

### 3. Nginx Configuration
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 📞 Hỗ trợ

Nếu gặp vấn đề, hãy kiểm tra:
1. File `.env` có đúng không
2. Database có kết nối được không
3. Các API keys có hiệu lực không
4. Logs trong thư mục `logs/`

**Email hỗ trợ**: nguyenngocduy0358591058@gmail.com


