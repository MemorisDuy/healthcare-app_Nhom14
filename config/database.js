const mysql = require('mysql2/promise'); // Dòng 1: Import mysql2 promise.
const dotenv = require('dotenv'); // Dòng 2: Import dotenv.
const winston = require('winston'); // Dòng 3: Import winston.

dotenv.config(); // Dòng 5: Load .env.

const logger = winston.createLogger({ level: 'info', format: winston.format.combine(winston.format.timestamp(), winston.format.json()), transports: [new winston.transports.File({ filename: 'logs/db.log' }), new winston.transports.Console()] }); // Dòng 7: Tạo logger DB.

const pool = mysql.createPool({ 
  host: process.env.DB_HOST || 'localhost', 
  user: process.env.DB_USER || 'healthcare_user', 
  password: process.env.DB_PASS || 'healthcare_pass', 
  database: process.env.DB_NAME || 'healthcare_db', 
  charset: 'utf8mb4', 
  waitForConnections: true, 
  connectionLimit: 10, 
  queueLimit: 0,
  enableKeepAlive: true,
  multipleStatements: false
}); // Dòng 9: Tạo pool với UTF-8 và cấu hình ổn định.

(async () => { try { await pool.getConnection(); logger.info('DB kết nối OK'); } catch (err) { logger.error('DB lỗi: ' + err.message); } })(); // Dòng 11: Test kết nối.

module.exports = pool; // Dòng 13: Export.