const express = require('express');
const router = express.Router();

const { 
  searchDrug, 
  searchDrugAdverseEvents, 
  searchDrugInteractions, 
  getPopularDrugs 
} = require('../controllers/drugController');
const { authMiddleware } = require('../middleware/auth');

// Tất cả routes cần authentication
router.use(authMiddleware);

// Drug search routes
router.get('/search/:drugName', searchDrug);
router.get('/adverse-events/:drugName', searchDrugAdverseEvents);
router.get('/interactions/:drugName', searchDrugInteractions);
router.get('/popular', getPopularDrugs);

module.exports = router;
