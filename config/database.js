const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const winston = require('winston');

dotenv.config();

// Tạo logger cho database
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/db.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Tạo database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'healthcare_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// Test database connection
(async () => {
  try {
    const connection = await pool.getConnection();
    logger.info('✅ Database connection established successfully');
    connection.release();
  } catch (err) {
    logger.error(`❌ Database connection failed: ${err.message}`);
    logger.error('Please check your database configuration in .env file');
  }
})();

// Handle pool errors
pool.on('error', (err) => {
  logger.error(`Database pool error: ${err.message}`);
});

module.exports = pool;