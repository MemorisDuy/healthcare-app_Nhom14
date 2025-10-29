const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const winston = require('winston');
const fs = require('fs');

// Load environment variables
dotenv.config();

// --- (Thêm) Import Middleware từ các file của bạn ---
// Import này bị thiếu, cần cho các routes bên dưới
const { authMiddleware, adminMiddleware } = require('./middleware/auth'); 
const { errorHandler } = require('./middleware/error');

// Tạo thư mục logs nếu chưa có
if (!fs.existsSync('logs')) {
  fs.mkdirSync('logs');
}

const app = express();
const PORT = process.env.PORT || 3000;

// Cấu hình logger (Giữ nguyên logger của bạn)
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/app.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Middleware cơ bản (Giữ nguyên)
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : true,
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting (Giữ nguyên)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: process.env.NODE_ENV === 'production' ? 100 : 500,
  message: {
    error: 'Quá nhiều requests, vui lòng thử lại sau 15 phút'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: process.env.NODE_ENV === 'production' ? 20 : 100,
  message: {
    error: 'Quá nhiều lần đăng nhập, vui lòng thử lại sau 15 phút'
  },
  skipSuccessfulRequests: true,
});

// Áp dụng rate limiting (Giữ nguyên)
app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Serve static files (Giữ nguyên)
app.use(express.static(path.join(__dirname, 'public')));

// Request logging middleware (Giữ nguyên)
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url} - ${req.ip}`);
  next();
});

// --- (Sửa) API Routes (Áp dụng authMiddleware đã import) ---
// Các route công khai
app.use('/api/auth', require('./routes/auth'));

// Các route cần xác thực (đăng nhập)
app.use('/api/user', authMiddleware, require('./routes/user'));
app.use('/api/predict', authMiddleware, require('./routes/predict'));
app.use('/api/calendar', authMiddleware, require('./routes/calendar'));
app.use('/api/drugs', authMiddleware, require('./routes/drugs'));
app.use('/api/chat', authMiddleware, require('./routes/chat'));

// Route cần quyền Admin
app.use('/api/admin', authMiddleware, adminMiddleware, require('./routes/admin'));

// --- (Thêm) ROUTE TEST LỖI (Nhiệm vụ 3) ---
// Thêm đoạn này vào server.js để kiểm tra errorHandler
app.get('/api/test-error', (req, res, next) => {
  try {
    // Cố tình tạo một lỗi
    throw new Error('Đây là lỗi test của Winston! Mọi thứ vẫn hoạt động.');
  } catch (error) {
    // Chuyển lỗi đến errorHandler toàn cục
    next(error);
  }
});
// --- KẾT THÚC ROUTE TEST LỖI ---

// Serve main pages (Giữ nguyên)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/dashboard.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/admin.html'));
});

// Health check endpoint (Giữ nguyên)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// 404 handler (Giữ nguyên)
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Trang không tồn tại',
    message: 'Vui lòng kiểm tra lại đường dẫn'
  });
});

// --- (Sửa) Error handling middleware ---
// Sử dụng biến 'errorHandler' đã import ở đầu file
app.use(errorHandler);

// Graceful shutdown (Giữ nguyên)
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start server (Giữ nguyên)
app.listen(PORT, () => {
  logger.info(`🚀 Healthcare App Server đang chạy trên port ${PORT}`);
  logger.info(`📱 Truy cập: http://localhost:${PORT}`);
  logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});
