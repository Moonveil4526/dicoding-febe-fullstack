const express = require('express');
const router = express.Router();
const { checkIn, getHistory, getStreak } = require('../controllers/attendanceController');
const verifyToken = require('../middleware/authMiddleware');

router.use(verifyToken);

router.post('/check-in', checkIn);

router.get('/history', getHistory);

router.get('/streak', getStreak);

module.exports = router;