const express = require('express');
const router = express.Router();

const { 
  predictDisease, 
  getPredictionHistory, 
  getPredictionDetail, 
  getDiseases,
  getPredictionStatistics 
} = require('../controllers/predictController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { validate, predictionSchema } = require('../utils/validation');

// Tất cả routes cần authentication
router.use(authMiddleware);

// Patient routes
router.post('/symptoms', validate(predictionSchema), predictDisease);
router.get('/history', getPredictionHistory);
router.get('/diseases', getDiseases);
router.get('/:predictionId', getPredictionDetail);

// Admin routes
router.get('/admin/statistics', adminMiddleware, getPredictionStatistics);

module.exports = router;
