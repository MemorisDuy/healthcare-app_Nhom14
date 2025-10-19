# 🔐 HƯỚNG DẪN ĐĂNG KÝ TÀI KHOẢN

## ✅ **VẤN ĐỀ ĐÃ ĐƯỢC SỬA!**

Tất cả lỗi đã được khắc phục:
- ✅ Sửa lỗi JavaScript `validateUsername is not defined`
- ✅ Sửa lỗi đăng ký tài khoản
- ✅ Thêm đầy đủ các function validation

## 🎯 **CÁCH ĐĂNG KÝ TÀI KHOẢN MỚI**

### 1. **Truy cập trang đăng ký**
- Mở trình duyệt: **http://localhost:3000**
- Nhấn **"Đăng ký ngay"** ở cuối form đăng nhập

### 2. **Điền thông tin đăng ký**

#### **Tên đăng nhập:**
- Chỉ chứa chữ cái, số và dấu gạch dưới
- Từ 3-30 ký tự
- Ví dụ: `ngocduy123`, `user_test`, `admin2024`

#### **Email:**
- Địa chỉ email hợp lệ
- Ví dụ: `ngocduy@gmail.com`, `user@example.com`

#### **Mật khẩu:**
- Ít nhất 6 ký tự
- **BẮT BUỘC:** Chứa ít nhất:
  - 1 chữ thường (a-z)
  - 1 chữ hoa (A-Z)  
  - 1 số (0-9)
- Ví dụ: `Test123456`, `MyPass123`, `Secure2024`

#### **Họ và tên:**
- Tên đầy đủ từ 2-100 ký tự
- Ví dụ: `Nguyễn Ngọc Duy`, `Trần Văn A`

#### **Tuổi:**
- Số nguyên từ 0-150
- Ví dụ: `21`, `25`, `30`

#### **Giới tính:**
- Chọn: Nam / Nữ / Khác

#### **Địa chỉ:**
- Địa chỉ nơi ở (tùy chọn)
- Tối đa 500 ký tự

### 3. **Ví dụ thông tin đăng ký hợp lệ:**

```
Tên đăng nhập: ngocduy2024
Email: ngocduy2024@gmail.com
Mật khẩu: Ngocduy@123
Họ và tên: Nguyễn Ngọc Duy
Tuổi: 21
Giới tính: Nam
Địa chỉ: Hồ Chí Minh
```

## 🚨 **LƯU Ý QUAN TRỌNG**

### **Nếu gặp lỗi "Email đã được sử dụng":**
- Thử email khác
- Hoặc sử dụng tài khoản có sẵn:
  - **Admin:** `admin` / `admin123`
  - **Doctor:** `doctor1` / `doctor123`
  - **Patient:** `patient1` / `patient123`

### **Nếu gặp lỗi mật khẩu:**
- Đảm bảo mật khẩu có đủ: chữ thường + chữ hoa + số
- Ví dụ: `Test123`, `MyPass456`, `Secure789`

## 🎉 **SAU KHI ĐĂNG KÝ THÀNH CÔNG**

1. **Thông báo:** "Đăng ký thành công! Vui lòng đăng nhập để sử dụng hệ thống"
2. **Tự động chuyển** về form đăng nhập
3. **Đăng nhập** với tài khoản vừa tạo
4. **Sử dụng** tất cả tính năng của ứng dụng

## 🔧 **KHẮC PHỤC SỰ CỐ**

### **Nếu vẫn không đăng ký được:**
1. **Refresh trang** (F5)
2. **Xóa cache trình duyệt** (Ctrl+Shift+Delete)
3. **Thử trình duyệt khác**
4. **Kiểm tra console** (F12) xem có lỗi JavaScript không

### **Nếu server không phản hồi:**
1. **Kiểm tra server** có đang chạy không
2. **Restart server:** 
   ```bash
   cd G:\DoAnThucTe\healthcare-app
   node server.js
   ```

## 📞 **HỖ TRỢ**

Nếu vẫn gặp vấn đề:
- **Email:** nguyenngocduy0358591058@gmail.com
- **Kiểm tra log:** Thư mục `logs/`
- **Test API:** http://localhost:3000/test-functionality.html

---

## 🎊 **CHÚC MỪNG!**

Bây giờ bạn có thể đăng ký và sử dụng tất cả tính năng của Healthcare App:
- 🧠 Dự đoán bệnh AI
- 📅 Quản lý lịch hẹn  
- 💊 Tra cứu thuốc
- 🤖 Chatbot tư vấn
- 👨‍⚕️ Quản lý hệ thống (nếu là admin)
