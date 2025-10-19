# 🏥 Healthcare Management & Disease Prediction System

> **Hệ thống Quản lý Y tế và Dự đoán Bệnh chuyên nghiệp** - Ứng dụng web toàn diện cho quản lý bệnh viện, dự đoán bệnh bằng AI, và tư vấn sức khỏe thông minh.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-blue.svg)](https://mysql.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Production%20Ready-brightgreen.svg)]()
[![Code Quality](https://img.shields.io/badge/Code%20Quality-Reviewed-blue.svg)]()

**✨ Last Updated: October 18, 2025 - Code reviewed and optimized**

## 🌟 Tính năng nổi bật

### 🤖 AI-Powered Disease Prediction
- **Dự đoán bệnh thông minh** sử dụng Clinical Tables API (NIH)
- **Phân tích triệu chứng** với độ chính xác cao
- **Gợi ý điều trị** dựa trên dữ liệu y tế chuẩn

### 💬 AI Health Assistant
- **Chatbot thông minh** powered by Google Gemini AI
- **Tư vấn sức khỏe 24/7** với kiến thức y tế chuyên sâu
- **Lịch sử chat** được lưu trữ an toàn

### 📅 Smart Appointment System
- **Đặt lịch hẹn trực tuyến** với bác sĩ chuyên khoa
- **Tích hợp Google Calendar** tự động đồng bộ
- **Email xác nhận** tự động qua Gmail SMTP

### 💊 Drug Information Database
- **Tra cứu thuốc** với OpenFDA API
- **Kiểm tra tác dụng phụ** và tương tác thuốc
- **Cơ sở dữ liệu thuốc** cập nhật liên tục

### 👨‍⚕️ Comprehensive Management
- **Quản lý bệnh nhân** với hồ sơ chi tiết
- **Quản lý bác sĩ** theo chuyên khoa
- **Dashboard admin** với thống kê real-time
- **Xuất báo cáo** CSV cho phân tích

## 🏗️ Kiến trúc hệ thống

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (HTML/CSS/JS) │◄──►│   (Node.js)     │◄──►│   (MySQL)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │   External APIs │
                    │ • Gemini AI     │
                    │ • Google Calendar│
                    │ • OpenFDA       │
                    │ • Clinical Tables│
                    └─────────────────┘
```

## 🚀 Cài đặt nhanh

### Yêu cầu hệ thống
- **Node.js** >= 14.0.0
- **MySQL** >= 5.7
- **RAM** >= 2GB
- **Disk** >= 1GB

### 1. Clone repository
```bash
git clone https://github.com/your-username/healthcare-app.git
cd healthcare-app
```

### 2. Cài đặt dependencies
```bash
npm install
```

### 3. Cấu hình database
```bash
# Tạo database
mysql -u root -p
CREATE DATABASE healthcare_db;
exit

# Import schema
mysql -u root -p healthcare_db < sql/healthcare-app.sql
```

### 4. Cấu hình environment
Tạo file `.env`:
```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASS=your_password
DB_NAME=healthcare_db

# JWT
JWT_SECRET=your_super_secret_key

# Email
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# API Keys
GEMINI_API_KEY=your_gemini_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
OPENFDA_API_KEY=your_openfda_key

# Server
PORT=3000
NODE_ENV=development
```

### 5. Chạy ứng dụng
```bash
# Development
npm run dev

# Production
npm start
```

Truy cập: `http://localhost:3000`

## 📱 Demo & Screenshots

### 🏠 Trang chủ
![Homepage](screenshots/homepage.png)
*Giao diện trang chủ thân thiện với người dùng*

### 🤖 Dự đoán bệnh
![Prediction](screenshots/prediction.png)
*Nhập triệu chứng và nhận dự đoán bệnh chính xác*

### 💬 Chatbot AI
![Chatbot](screenshots/chatbot.png)
*Tư vấn sức khỏe 24/7 với AI thông minh*

### 📅 Quản lý lịch hẹn
![Appointments](screenshots/appointments.png)
*Đặt lịch hẹn và quản lý lịch trình*

### 👨‍⚕️ Dashboard Admin
![Admin Dashboard](screenshots/admin-dashboard.png)
*Thống kê tổng quan và quản lý hệ thống*

## 🧪 Test Cases

### Tài khoản mẫu
| Role | Username | Password | Mô tả |
|------|----------|----------|-------|
| Admin | `admin` | `admin123` | Quản trị viên hệ thống |
| Patient | `patient1` | `patient123` | Bệnh nhân mẫu |
| Doctor | `doctor1` | `doctor123` | Bác sĩ mẫu |

### Test Scenarios
1. **Đăng ký tài khoản mới** → Kiểm tra email xác nhận
2. **Dự đoán bệnh** → Nhập: "headache fever cough"
3. **Chat với AI** → Hỏi: "Triệu chứng cảm cúm là gì?"
4. **Tra cứu thuốc** → Tìm: "paracetamol"
5. **Đặt lịch hẹn** → Chọn bác sĩ và thời gian
6. **Quản lý admin** → Xem thống kê và xuất báo cáo

## 🔧 API Documentation

### Authentication
```javascript
// Đăng ký
POST /api/auth/register
{
  "username": "user123",
  "email": "user@example.com",
  "password": "password123",
  "name": "Nguyễn Văn A",
  "age": 25,
  "gender": "male"
}

// Đăng nhập
POST /api/auth/login
{
  "username": "user123",
  "password": "password123"
}
```

### Disease Prediction
```javascript
// Dự đoán bệnh
POST /api/predict/symptoms
{
  "symptoms": "headache fever cough"
}
```

### Chat
```javascript
// Chat với AI
POST /api/chat/send
{
  "query": "Làm gì khi bị sốt?"
}
```

### Appointments
```javascript
// Đặt lịch hẹn
POST /api/calendar/appointments
{
  "doctor_id": 1,
  "date_time": "2024-01-15T10:00:00Z"
}
```

## 🛡️ Security Features

- **JWT Authentication** với refresh token
- **Password hashing** với bcrypt
- **Rate limiting** chống spam
- **Input validation** với Joi
- **CORS protection** cấu hình an toàn
- **SQL injection prevention** với prepared statements

## 📊 Performance & Monitoring

### Logging
- **Winston logger** với multiple transports
- **Structured logging** cho dễ phân tích
- **Error tracking** chi tiết

### Database
- **Connection pooling** tối ưu hiệu suất
- **Indexed queries** cho tốc độ cao
- **Transaction support** đảm bảo tính toàn vẹn

### Caching
- **Session caching** cho authentication
- **API response caching** giảm tải server
- **Database query caching** tăng tốc độ

## 🚀 Deployment

### Docker
```bash
# Build image
docker build -t healthcare-app .

# Run container
docker run -p 3000:3000 healthcare-app
```

### Heroku
```bash
# Deploy to Heroku
git push heroku main
```

### VPS/Cloud
```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start server.js --name healthcare-app
pm2 save
pm2 startup
```

## 🤝 Contributing

1. Fork repository
2. Tạo feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Tạo Pull Request

## 📄 License

Dự án được phân phối dưới [MIT License](LICENSE).

## 👥 Team

- **Nguyễn Ngọc Duy** - Full Stack Developer
- **Email**: nguyenngocduy0358591058@gmail.com
- **GitHub**: [@your-username](https://github.com/your-username)

## 🙏 Acknowledgments

- **NIH Clinical Tables API** - Dữ liệu y tế chuẩn
- **Google Gemini AI** - AI assistant thông minh
- **OpenFDA API** - Thông tin thuốc chính xác
- **Google Calendar API** - Tích hợp lịch hẹn
- **MySQL Community** - Database engine mạnh mẽ

## 📈 Roadmap

### Version 2.0
- [ ] **Mobile App** (React Native)
- [ ] **Telemedicine** video calls
- [ ] **IoT Integration** thiết bị y tế
- [ ] **Blockchain** bảo mật hồ sơ bệnh án

### Version 3.0
- [ ] **Machine Learning** model training
- [ ] **Image Analysis** X-ray, MRI
- [ ] **Voice Assistant** điều khiển bằng giọng nói
- [ ] **Multi-language** hỗ trợ đa ngôn ngữ

---

<div align="center">

**⭐ Nếu dự án hữu ích, hãy cho chúng tôi một star! ⭐**

[![GitHub stars](https://img.shields.io/github/stars/your-username/healthcare-app.svg?style=social&label=Star)](https://github.com/your-username/healthcare-app)
[![GitHub forks](https://img.shields.io/github/forks/your-username/healthcare-app.svg?style=social&label=Fork)](https://github.com/your-username/healthcare-app/fork)

</div>