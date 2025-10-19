# ⚡ Quick Start Guide - Healthcare App

## 🚀 Chạy ứng dụng trong 3 bước

### Bước 1: Cài đặt
```bash
# Clone và cài đặt
git clone <repository-url>
cd healthcare-app
npm install
```

### Bước 2: Cấu hình Database
```bash
# Tạo database
mysql -u root -p
CREATE DATABASE healthcare_db;
exit

# Import data
mysql -u root -p healthcare_db < sql/healthcare-app.sql
```

### Bước 3: Chạy ứng dụng
```bash
# Tạo file .env từ template
cp env.example .env

# Chỉnh sửa .env với thông tin của bạn
# Đặc biệt: DB_PASS, EMAIL_USER, EMAIL_PASS

# Chạy ứng dụng
npm run dev
```

## 🎯 Truy cập ứng dụng

Mở trình duyệt: `http://localhost:3000`

### Tài khoản test:
- **Admin**: `admin` / `admin123`
- **Patient**: `patient1` / `patient123`
- **Doctor**: `doctor1` / `doctor123`

## 🧪 Test nhanh các tính năng

### 1. Dự đoán bệnh
- Đăng nhập → Dự đoán bệnh
- Nhập: "headache fever cough"
- Xem kết quả dự đoán

### 2. Chatbot AI
- Đăng nhập → Chat
- Hỏi: "Triệu chứng cảm cúm là gì?"
- Nhận phản hồi từ AI

### 3. Tra cứu thuốc
- Đăng nhập → Tra cứu thuốc
- Tìm: "aspirin"
- Xem thông tin chi tiết

### 4. Đặt lịch hẹn
- Đăng nhập → Lịch hẹn
- Chọn bác sĩ và thời gian
- Nhận email xác nhận

### 5. Dashboard Admin
- Đăng nhập admin → Dashboard
- Xem thống kê tổng quan
- Quản lý users, patients, doctors

## 🔧 Troubleshooting

### Lỗi kết nối Database
```bash
# Kiểm tra MySQL
sudo service mysql status
sudo service mysql start
```

### Lỗi port 3000
```bash
# Tìm và kill process
lsof -i :3000
kill -9 <PID>
```

### Lỗi API keys
- Kiểm tra file `.env`
- Đảm bảo API keys còn hiệu lực
- Kiểm tra kết nối internet

## 📱 Test trên mobile

1. Tìm IP máy tính: `ipconfig` (Windows) hoặc `ifconfig` (Mac/Linux)
2. Truy cập: `http://<IP>:3000` từ điện thoại
3. Ứng dụng responsive, hoạt động tốt trên mobile

## 🐳 Chạy với Docker

```bash
# Chạy với Docker Compose
docker-compose up -d

# Xem logs
docker-compose logs -f

# Dừng
docker-compose down
```

## 📊 Monitoring

```bash
# Xem logs real-time
tail -f logs/app.log

# Kiểm tra health
curl http://localhost:3000/health
```

## 🎉 Hoàn thành!

Bạn đã có một hệ thống Healthcare App hoàn chỉnh với:
- ✅ Dự đoán bệnh bằng AI
- ✅ Chatbot tư vấn sức khỏe
- ✅ Quản lý lịch hẹn
- ✅ Tra cứu thuốc
- ✅ Dashboard admin
- ✅ Email notifications
- ✅ Responsive design

**Chúc bạn thành công với dự án! 🎊**


