const express = require('express');
const router = express.Router();

const { getAllCourses, getCourseDetail } = require('../controllers/courseController');
const verifyToken = require('../middleware/authMiddleware');

router.get('/', verifyToken, getAllCourses);


router.get('/:id', verifyToken, getCourseDetail);

module.exports = router;