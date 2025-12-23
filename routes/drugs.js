const express = require('express');
const router = express.Router();

const { 
  searchDrug, 
  searchDrugAdverseEvents, 
  searchDrugInteractions, 
  getPopularDrugs,
  getSearchHistory,
  getAllDrugs,
  checkInteraction
} = require('../controllers/drugController');

const { searchByCategory } = require('../controllers/categoryController');

// Drug search routes - không cần authentication
router.get('/search/:drugName', searchDrug);
router.post('/search', searchDrug);
router.get('/adverse-events/:drugName', searchDrugAdverseEvents);
router.post('/adverse-events', searchDrugAdverseEvents);
router.get('/interactions/:drugName', searchDrugInteractions);
router.post('/interactions', searchDrugInteractions);
router.get('/popular', getPopularDrugs);
router.get('/history', getSearchHistory);
router.post('/history', getSearchHistory); // Thêm route POST để lưu lịch sử

// Lấy toàn bộ danh sách thuốc
router.get('/all', getAllDrugs);
router.get('/list', getAllDrugs);

// Kiểm tra tương tác giữa 2 thuốc
router.post('/check-interaction', checkInteraction);

// Tìm kiếm theo danh mục
router.get('/category/:category', searchByCategory);

module.exports = router;
