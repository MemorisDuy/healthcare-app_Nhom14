# 🏥 HƯỚNG DẪN SỬ DỤNG HEALTHCARE APP

## 📋 Tổng quan
Healthcare App là hệ thống quản lý y tế và dự đoán bệnh AI với các tính năng:
- 🔐 Đăng nhập/Đăng ký tài khoản
- 🧠 Dự đoán bệnh bằng AI
- 📅 Quản lý lịch hẹn
- 💊 Tra cứu thuốc
- 🤖 Chatbot tư vấn y tế
- 👨‍⚕️ Quản lý bác sĩ và bệnh nhân

## 🚀 Cách khởi động ứng dụng

### 1. Khởi động server
```bash
cd G:\DoAnThucTe\healthcare-app
node server.js
```

### 2. Truy cập ứng dụng
Mở trình duyệt và truy cập: **http://localhost:3000**

## 👤 Tài khoản có sẵn

### Tài khoản Admin
- **Username:** `admin`
- **Password:** `admin123`
- **Quyền:** Quản lý toàn bộ hệ thống

### Tài khoản Bác sĩ
- **Username:** `doctor1`
- **Password:** `doctor123`
- **Quyền:** Quản lý bệnh nhân, lịch hẹn

### Tài khoản Bệnh nhân
- **Username:** `patient1`
- **Password:** `patient123`
- **Quyền:** Sử dụng các tính năng cơ bản

## 📝 Đăng ký tài khoản mới

### Yêu cầu mật khẩu:
- Ít nhất 6 ký tự
- Chứa ít nhất 1 chữ thường (a-z)
- Chứa ít nhất 1 chữ hoa (A-Z)
- Chứa ít nhất 1 số (0-9)

### Thông tin cần nhập:
- **Tên đăng nhập:** Chỉ chứa chữ cái và số (3-30 ký tự)
- **Email:** Địa chỉ email hợp lệ
- **Mật khẩu:** Theo yêu cầu trên
- **Họ và tên:** Tên đầy đủ (2-100 ký tự)
- **Tuổi:** Số nguyên từ 0-150
- **Giới tính:** Nam/Nữ/Khác
- **Địa chỉ:** Địa chỉ nơi ở (tùy chọn)

## 🎯 Hướng dẫn sử dụng các tính năng

### 1. 🧠 Dự đoán bệnh AI
1. Đăng nhập vào hệ thống
2. Chọn **"Dự đoán bệnh"** từ menu
3. Nhập mô tả triệu chứng chi tiết
4. Điền thông tin bổ sung (tuổi, giới tính, thời gian, mức độ)
5. Chọn tiền sử bệnh nếu có
6. Nhấn **"Dự đoán bệnh"**
7. Xem kết quả và khuyến nghị

**Lưu ý:** Kết quả chỉ mang tính tham khảo, cần tham khảo ý kiến bác sĩ.

### 2. 📅 Quản lý lịch hẹn
1. Chọn **"Lịch hẹn"** từ menu
2. Xem lịch hẹn hiện tại
3. Tạo lịch hẹn mới (nếu có quyền)
4. Cập nhật hoặc hủy lịch hẹn

### 3. 💊 Tra cứu thuốc
1. Chọn **"Tra cứu thuốc"** từ menu
2. Nhập tên thuốc hoặc thành phần
3. Xem thông tin chi tiết về thuốc
4. Kiểm tra tương tác thuốc

### 4. 🤖 Chatbot tư vấn
1. Chọn **"Chatbot"** từ menu
2. Nhập câu hỏi về sức khỏe
3. Nhận tư vấn từ AI
4. Xem lịch sử chat

### 5. 👨‍⚕️ Admin Panel (chỉ Admin)
1. Đăng nhập với tài khoản admin
2. Chọn **"Admin"** từ menu
3. Quản lý:
   - Người dùng
   - Bác sĩ
   - Bệnh nhân
   - Lịch hẹn
   - Thống kê hệ thống

## 🔧 Khắc phục sự cố

### Lỗi đăng nhập
- Kiểm tra username/password
- Đảm bảo tài khoản đã được tạo
- Thử tài khoản mặc định

### Lỗi dự đoán bệnh
- Kiểm tra kết nối internet
- Đảm bảo đã đăng nhập
- Thử mô tả triệu chứng chi tiết hơn

### Lỗi kết nối
- Kiểm tra server có đang chạy không
- Restart server nếu cần
- Kiểm tra port 3000 có bị chiếm không

## 📊 Test tính năng

Truy cập **http://localhost:3000/test-functionality.html** để test các tính năng:
- ✅ Server status
- ✅ Database connection
- ✅ Authentication
- ✅ Prediction API

## 🛠️ Cấu hình môi trường

File `.env` chứa các cấu hình:
- Database connection
- JWT secrets
- Email settings
- API keys

## 📞 Hỗ trợ

Nếu gặp vấn đề, hãy:
1. Kiểm tra log trong thư mục `logs/`
2. Restart server
3. Kiểm tra kết nối database
4. Liên hệ: nguyenngocduy0358591058@gmail.com

## 🎉 Chúc bạn sử dụng hiệu quả!

Healthcare App được thiết kế để hỗ trợ tốt nhất cho việc quản lý y tế và chăm sóc sức khỏe.
