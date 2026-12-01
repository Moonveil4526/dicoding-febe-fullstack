const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const {
  saveLearningTime,
  getLearningTimeWeekly,
  getTodayLearningTime
} = require('../controllers/learningTimeController');

// Semua route memerlukan autentikasi
router.post('/save', verifyToken, saveLearningTime);
router.get('/weekly', verifyToken, getLearningTimeWeekly);
router.get('/today', verifyToken, getTodayLearningTime);

module.exports = router;
