-- Dòng 1: Tạo database nếu chưa tồn tại để tránh lỗi khi chạy lại script.
CREATE DATABASE IF NOT EXISTS healthcare_db;

-- Dòng 3: Chọn database để thực thi các lệnh tiếp theo.
USE healthcare_db;

-- Dòng 6: Tạo bảng users - lưu thông tin đăng nhập của người dùng (bệnh nhân, bác sĩ, admin).
CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY, -- Dòng 8: ID tự tăng, là khóa chính.
  username VARCHAR(50) UNIQUE NOT NULL, -- Dòng 9: Tên đăng nhập, duy nhất, bắt buộc.
  password VARCHAR(255) NOT NULL, -- Dòng 10: Mật khẩu đã hash (dài vì bcrypt).
  email VARCHAR(100) UNIQUE NOT NULL, -- Dòng 11: Email duy nhất, bắt buộc.
  role ENUM('patient', 'doctor', 'admin') DEFAULT 'patient', -- Dòng 12: Vai trò (patient/doctor/admin), mặc định là patient.
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Dòng 13: Thời gian tạo user, tự động lấy thời điểm hiện tại.
  INDEX idx_username (username) -- Dòng 14: Tạo index trên username để tìm kiếm nhanh, tối ưu hiệu suất (tính pro).
);

-- Dòng 17: Tạo bảng patients - lưu hồ sơ bệnh nhân, liên kết với users qua user_id.
CREATE TABLE patients (
  patient_id INT AUTO_INCREMENT PRIMARY KEY, -- Dòng 19: ID tự tăng, khóa chính.
  user_id INT NOT NULL, -- Dòng 20: Khóa ngoại liên kết với users.user_id.
  name VARCHAR(100) NOT NULL, -- Dòng 21: Tên bệnh nhân, bắt buộc.
  age INT CHECK (age >= 0), -- Dòng 22: Tuổi, kiểm tra phải >= 0 (tính pro, ràng buộc dữ liệu).
  gender ENUM('male', 'female', 'other'), -- Dòng 23: Giới tính, có thể là nam/nữ/khác.
  address TEXT, -- Dòng 24: Địa chỉ, dùng TEXT để hỗ trợ chuỗi dài.
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE -- Dòng 25: FK liên kết với users, xóa user thì xóa patient (CASCADE).
);

-- Dòng 28: Tạo bảng doctors - lưu thông tin bác sĩ.
CREATE TABLE doctors (
  doctor_id INT AUTO_INCREMENT PRIMARY KEY, -- Dòng 30: ID tự tăng.
  name VARCHAR(100) NOT NULL, -- Dòng 31: Tên bác sĩ, bắt buộc.
  specialization VARCHAR(100), -- Dòng 32: Chuyên khoa (VD: Tim mạch).
  contact VARCHAR(20), -- Dòng 33: Số điện thoại hoặc email liên hệ.
  INDEX idx_specialization (specialization) -- Dòng 34: Index trên chuyên khoa để tìm kiếm nhanh (tính pro).
);

-- Dòng 37: Tạo bảng diseases - lưu danh sách bệnh và thông tin liên quan.
CREATE TABLE diseases (
  disease_id INT AUTO_INCREMENT PRIMARY KEY, -- Dòng 39: ID tự tăng.
  name VARCHAR(100) NOT NULL, -- Dòng 40: Tên bệnh, bắt buộc.
  description TEXT, -- Dòng 41: Mô tả bệnh, có thể dài.
  icd_code VARCHAR(20) UNIQUE, -- Dòng 42: Mã ICD từ API Clinical Tables, duy nhất.
  treatment TEXT, -- Dòng 43: Hướng dẫn điều trị sơ bộ.
  INDEX idx_icd_code (icd_code) -- Dòng 44: Index trên icd_code để tối ưu tìm kiếm.
);

-- Dòng 47: Tạo bảng appointments - lưu lịch hẹn giữa bệnh nhân và bác sĩ.
CREATE TABLE appointments (
  appointment_id INT AUTO_INCREMENT PRIMARY KEY, -- Dòng 49: ID tự tăng.
  patient_id INT NOT NULL, -- Dòng 50: FK liên kết với patients.patient_id.
  doctor_id INT, -- Dòng 51: FK liên kết với doctors.doctor_id.
  date_time DATETIME NOT NULL, -- Dòng 52: Thời gian hẹn, bắt buộc.
  status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending', -- Dòng 53: Trạng thái lịch hẹn, mặc định là pending.
  patient_email VARCHAR(100), -- Email liên hệ mà bệnh nhân nhập khi đặt lịch để nhận xác nhận từ bác sĩ.
  patient_phone VARCHAR(20), -- Số điện thoại liên hệ mà bệnh nhân nhập khi đặt lịch.
  FOREIGN KEY (patient_id) REFERENCES patients(patient_id) ON DELETE CASCADE, -- Dòng 54: FK patient, xóa patient thì xóa lịch hẹn.
  FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id) ON DELETE SET NULL -- Dòng 55: FK doctor, xóa bác sĩ thì để null.
);

-- Dòng 58: Tạo bảng predictions - lưu kết quả dự đoán bệnh từ triệu chứng.
CREATE TABLE predictions (
  pred_id INT AUTO_INCREMENT PRIMARY KEY, -- Dòng 60: ID tự tăng.
  patient_id INT NOT NULL, -- Dòng 61: FK liên kết patient.
  symptoms TEXT NOT NULL, -- Dòng 62: Triệu chứng nhập vào (VD: "headache fever").
  predicted_disease_id INT, -- Dòng 63: FK liên kết với diseases, có thể null nếu không map được.
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Dòng 64: Thời gian dự đoán.
  FOREIGN KEY (patient_id) REFERENCES patients(patient_id) ON DELETE CASCADE, -- Dòng 65: FK patient, cascade.
  FOREIGN KEY (predicted_disease_id) REFERENCES diseases(disease_id) ON DELETE SET NULL -- Dòng 66: FK disease, set null.
);

-- Dòng 69: Tạo bảng chat_logs - lưu lịch sử chat với chatbot Gemini.
CREATE TABLE chat_logs (
  log_id INT AUTO_INCREMENT PRIMARY KEY, -- Dòng 71: ID tự tăng.
  user_id INT NOT NULL, -- Dòng 72: FK liên kết với users.
  query TEXT NOT NULL, -- Dòng 73: Câu hỏi từ user.
  response TEXT, -- Dòng 74: Phản hồi từ Gemini API.
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Dòng 75: Thời gian chat.
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE -- Dòng 76: FK user, cascade.
);

-- Dòng 79: Trigger để log thay đổi trong bảng users (tính pro).
DELIMITER $$ -- Dòng 80: Đổi delimiter để viết trigger.
CREATE TRIGGER log_user_changes -- Dòng 81: Tạo trigger tên log_user_changes.
AFTER UPDATE ON users -- Dòng 82: Chạy sau khi update bảng users.
FOR EACH ROW -- Dòng 83: Áp dụng cho mỗi row bị update.
BEGIN -- Dòng 84: Bắt đầu logic trigger.
  INSERT INTO chat_logs (user_id, query, response, date) -- Dòng 85: Insert log vào chat_logs (tạm dùng bảng này).
  VALUES (OLD.user_id, 'User updated', CONCAT('Username: ', OLD.username, ' -> ', NEW.username), NOW()); -- Dòng 86: Ghi log thay đổi username.
END$$ -- Dòng 87: Kết thúc trigger.
DELIMITER ; -- Dòng 88: Reset delimiter về mặc định.

-- Dòng 90: Seed data mẫu để test hệ thống.
-- Lưu ý: Password hash phải tạo bằng bcrypt trong code trước khi insert (hash mẫu dưới đây, thay bằng thật).
INSERT INTO users (username, password, email, role) VALUES -- Dòng 92: Insert users mẫu.
  ('admin', '$2b$10$K.ExampleHashForAdmin1234567890', 'admin@example.com', 'admin'), -- Dòng 93: Admin (hash mẫu).
  ('patient1', '$2b$10$K.ExampleHashForPatient123456', 'patient1@example.com', 'patient'), -- Dòng 94: Bệnh nhân.
  ('doctor1', '$2b$10$K.ExampleHashForDoctor123456', 'doctor1@example.com', 'doctor'); -- Dòng 95: Bác sĩ.

INSERT INTO patients (user_id, name, age, gender, address) VALUES -- Dòng 97: Insert patients mẫu.
  (2, 'Nguyễn Văn A', 30, 'male', 'Hà Nội'), -- Dòng 98: Bệnh nhân cho user_id=2.
  (3, 'Trần Thị B', 45, 'female', 'TP.HCM'); -- Dòng 99: Patient cho doctor (tạm dùng để test).

INSERT INTO doctors (name, specialization, contact) VALUES -- Dòng 101: Insert bác sĩ mẫu.
  ('Bác sĩ Lê Văn C', 'Tim mạch', '0123456789'), -- Dòng 102: Bác sĩ 1.
  ('Bác sĩ Phạm Thị D', 'Nội khoa', '0987654321'); -- Dòng 103: Bác sĩ 2.

INSERT INTO diseases (name, description, icd_code, treatment) VALUES -- Dòng 105: Insert bệnh mẫu.
  ('Đau đầu', 'Đau đầu phổ biến do stress hoặc thiếu ngủ', 'R51', 'Nghỉ ngơi, dùng paracetamol'), -- Dòng 106: Bệnh đau đầu.
  ('Sốt', 'Nhiệt độ cơ thể cao do nhiễm trùng', 'R50', 'Hạ sốt, uống nhiều nước'), -- Dòng 107: Bệnh sốt.
  ('Ho', 'Ho do cảm lạnh hoặc dị ứng', 'R05', 'Uống siro ho, giữ ấm'); -- Dòng 108: Bệnh ho.

INSERT INTO appointments (patient_id, doctor_id, date_time, status) VALUES -- Dòng 110: Insert lịch hẹn mẫu.
  (1, 1, '2025-10-12 10:00:00', 'pending'), -- Dòng 111: Lịch hẹn mẫu cho patient_id=1.
  (2, 2, '2025-10-13 14:00:00', 'confirmed'); -- Dòng 112: Lịch hẹn khác.

INSERT INTO predictions (patient_id, symptoms, predicted_disease_id) VALUES -- Dòng 114: Insert dự đoán mẫu.
  (1, 'headache fever', 1), -- Dòng 115: Dự đoán đau đầu cho patient_id=1.
  (2, 'cough fever', 2); -- Dòng 116: Dự đoán sốt cho patient_id=2.

INSERT INTO chat_logs (user_id, query, response) VALUES -- Dòng 118: Insert log chat mẫu.
  (2, 'Làm gì khi bị sốt?', 'Uống nhiều nước, nghỉ ngơi và dùng thuốc hạ sốt.'), -- Dòng 119: Chat mẫu.
  (2, 'Đau đầu là gì?', 'Đau đầu có thể do stress, nên nghỉ ngơi.'); -- Dòng 120: Chat mẫu khác.
  
 -- Dòng 1: Chọn database để thực thi các lệnh, tránh lỗi "No database selected"
USE healthcare_db;

-- Dòng 4: Cập nhật bảng users - thêm cột notification_token
ALTER TABLE users
ADD COLUMN notification_token VARCHAR(255) NULL;

-- Dòng 8: Tạo bảng posts - lưu bài đăng của người dùng
CREATE TABLE posts (
  post_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  image_url VARCHAR(255),
  tags VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  status ENUM('pending', 'approved', 'rejected', 'deleted') DEFAULT 'pending',
  approved_by INT,
  rejection_reason TEXT,
  report_count INT DEFAULT 0,
  likes_count INT DEFAULT 0,
  comments_count INT DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (approved_by) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_title (title),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- Dòng 21: Tạo bảng comments - lưu bình luận dưới bài đăng
CREATE TABLE comments (
  comment_id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  content TEXT NOT NULL,
  is_doctor_response BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_post_id (post_id),
  INDEX idx_created_at (created_at)
);

-- Tạo bảng post_likes - lưu tương tác cảm xúc của người dùng với bài đăng
CREATE TABLE post_likes (
  like_id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  reaction_type ENUM('useful', 'empathy', 'care') DEFAULT 'useful',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE KEY unique_post_user_like (post_id, user_id),
  INDEX idx_post_id (post_id)
);

-- Tạo bảng post_reports - lưu báo cáo bài đăng vi phạm
CREATE TABLE post_reports (
  report_id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  reported_by INT NOT NULL,
  reason VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending', 'reviewed', 'resolved') DEFAULT 'pending',
  admin_notes TEXT,
  FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
  FOREIGN KEY (reported_by) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- Tạo bảng user_followers - lưu quan hệ theo dõi giữa các người dùng
CREATE TABLE user_followers (
  follow_id INT AUTO_INCREMENT PRIMARY KEY,
  follower_id INT NOT NULL,
  following_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (follower_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (following_id) REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE KEY unique_follow (follower_id, following_id),
  INDEX idx_following_id (following_id)
);

-- Thêm cột verified vào users để đánh dấu bác sĩ đã xác thực
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_date TIMESTAMP NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS license_number VARCHAR(50) NULL;

-- Dòng 33: Tạo bảng messages - lưu tin nhắn
CREATE TABLE messages (
  message_id INT AUTO_INCREMENT PRIMARY KEY,
  sender_id INT NOT NULL,
  receiver_id INT,
  content TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_read BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_sender_receiver (sender_id, receiver_id)
);

-- Dòng 46: Trigger log khi bài đăng bị xóa
DELIMITER $$
CREATE TRIGGER log_post_deletion
AFTER UPDATE ON posts
FOR EACH ROW
BEGIN
  IF NEW.status = 'deleted' AND OLD.status = 'active' THEN
    INSERT INTO chat_logs (user_id, query, response, date)
    VALUES (OLD.user_id, 'Post deleted', CONCAT('Post ID: ', OLD.post_id, ' - ', OLD.title), NOW());
  END IF;
END$$
DELIMITER ;

-- Dòng 58: Seed data mẫu cho tính năng cộng đồng
INSERT INTO posts (user_id, title, content, image_url) VALUES
  (2, 'Đau đầu kéo dài', 'Mình bị đau đầu 3 ngày, ai biết cách chữa không?', NULL),
  (3, 'Kinh nghiệm hạ sốt', 'Uống nước ấm và nghỉ ngơi rất hiệu quả!', 'http://example.com/image.jpg');

INSERT INTO comments (post_id, user_id, content) VALUES
  (1, 3, 'Bạn nên đi khám bác sĩ nhé!'),
  (2, 2, 'Cảm ơn bác sĩ, mình sẽ thử!');

INSERT INTO messages (sender_id, receiver_id, content) VALUES
  (2, 3, 'Bác sĩ ơi, mình cần tư vấn đau đầu!'),
  (3, 2, 'Bạn cứ nghỉ ngơi, mai gặp nhé!'); -- << SỬA LỖI: Đã thêm dấu chấm phẩy ở đây