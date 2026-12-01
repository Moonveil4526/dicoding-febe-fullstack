const express = require("express");
const router = express.Router();
const progressController = require("../controllers/progressController");
const verifyToken = require("../middleware/authMiddleware");

router.use(verifyToken);


router.get("/progress", progressController.getUserProgress);
router.post("/progress", progressController.updateUserProgress);


router.get("/settings", progressController.getUserSettings);
router.post("/settings", progressController.updateUserSettings);


router.get("/schedule-status", progressController.getScheduleStatus);


router.get("/leaderboard", progressController.getLeaderboard);

// ===== UPDATE STREAK SAAT BUKA COURSE =====
router.post("/update-streak-on-course", progressController.updateStreakOnCourse);

module.exports = router;
