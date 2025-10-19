// config/logger.js

const winston = require('winston');

// Định nghĩa các cấp độ log (levels) và màu sắc (colors)
const logLevels = {
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    http: 3, // Thêm cấp độ http để log request
    debug: 4,
  },
  colors: {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'white',
  },
};

// Thêm màu sắc vào winston
winston.addColors(logLevels.colors);

// Định dạng log
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`
  )
);

// Định dạng cho console (thêm màu)
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`
  )
);

// Tạo logger
const logger = winston.createLogger({
  levels: logLevels.levels,
  format: logFormat,
  transports: [
    // 1. Ghi tất cả log có level 'info' trở lên ra console
    new winston.transports.Console({
      level: 'info', // Hoặc 'debug' nếu bạn muốn thấy tất cả
      format: consoleFormat,
    }),

    // 2. Ghi tất cả log có level 'error' ra file `logs/error.log`
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
    }),

    // 3. Ghi tất cả log (mọi level) ra file `logs/combined.log`
    new winston.transports.File({
      filename: 'logs/combined.log',
    }),
  ],
  exitOnError: false, // Không thoát ứng dụng nếu có lỗi khi ghi log
});

// Tạo một stream để tích hợp với Morgan (logging HTTP request)
logger.stream = {
  write: (message) => {
    // Xóa ký tự xuống dòng thừa của Morgan
    logger.http(message.trim());
  },
};

module.exports = logger;