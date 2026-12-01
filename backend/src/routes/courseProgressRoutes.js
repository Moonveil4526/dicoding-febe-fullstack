const express = require("express");
const router = express.Router();
const courseProgressController = require("../controllers/courseProgressController");
const verifyToken = require("../middleware/authMiddleware");


router.post("/track", verifyToken, courseProgressController.trackModuleRead);


router.get("/dashboard-stats", verifyToken, courseProgressController.getDashboardStats);


router.get("/", verifyToken, courseProgressController.getAllUserProgress);


router.get("/:course_id", verifyToken, courseProgressController.getCourseProgress);

module.exports = router;
