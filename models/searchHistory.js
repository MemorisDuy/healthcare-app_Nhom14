const db = require('../config/database');

/**
 * Tạo bảng lịch sử tìm kiếm nếu chưa tồn tại
 */
const createTable = async () => {
  const sql = `
    CREATE TABLE IF NOT EXISTS search_history (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id VARCHAR(100) NOT NULL,
      query VARCHAR(255) NOT NULL,
      search_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      result_count INT DEFAULT 0,
      INDEX idx_user_date (user_id, search_date DESC),
      INDEX idx_query (query)
    )
  `;
  
  try {
    await db.query(sql);
    console.log('search_history table ready');
  } catch (err) {
    console.error('Error creating search_history table:', err);
  }
};

/**
 * Thêm lịch sử tìm kiếm
 */
const addSearchHistory = async (userId, query, resultCount = 0) => {
  const sql = `
    INSERT INTO search_history (user_id, query, result_count)
    VALUES (?, ?, ?)
  `;
  
  try {
    const result = await db.query(sql, [userId || 'anonymous', query, resultCount]);
    return result;
  } catch (err) {
    console.error('Error adding search history:', err);
    throw err;
  }
};

/**
 * Lấy lịch sử tìm kiếm của người dùng
 */
const getSearchHistory = async (userId, limit = 50) => {
  const sql = `
    SELECT id, query, search_date, result_count
    FROM search_history
    WHERE user_id = ?
    ORDER BY search_date DESC
    LIMIT ?
  `;
  
  try {
    const [results] = await db.query(sql, [userId || 'anonymous', limit]);
    return results;
  } catch (err) {
    console.error('Error getting search history:', err);
    throw err;
  }
};

/**
 * Xóa lịch sử tìm kiếm của người dùng
 */
const clearSearchHistory = async (userId) => {
  const sql = `
    DELETE FROM search_history
    WHERE user_id = ?
  `;
  
  try {
    const result = await db.query(sql, [userId || 'anonymous']);
    return result;
  } catch (err) {
    console.error('Error clearing search history:', err);
    throw err;
  }
};

/**
 * Xóa một mục lịch sử tìm kiếm
 */
const deleteSearchHistoryItem = async (id) => {
  const sql = `
    DELETE FROM search_history
    WHERE id = ?
  `;
  
  try {
    const result = await db.query(sql, [id]);
    return result;
  } catch (err) {
    console.error('Error deleting search history item:', err);
    throw err;
  }
};

// Tạo bảng khi module được load
createTable();

module.exports = {
  createTable,
  addSearchHistory,
  getSearchHistory,
  clearSearchHistory,
  deleteSearchHistoryItem
};
