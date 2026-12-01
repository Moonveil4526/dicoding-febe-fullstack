const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
  updatePassword,
} = require("../controllers/userController");

const verifyToken = require("../middleware/authMiddleware");
const upload = require("../config/upload");

router.post("/register", registerUser);

router.post("/login", loginUser);

router.get("/profile", verifyToken, getUserProfile);

router.put("/profile", verifyToken, updateUserProfile);

router.post(
  "/profile/picture",
  verifyToken,
  upload.single("profile_picture"),
  uploadProfilePicture
);

router.put("/password", verifyToken, updatePassword);

module.exports = router;
