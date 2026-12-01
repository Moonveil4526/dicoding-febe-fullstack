const pool = require("../config/database");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ message: "Nama, Email dan password harus diisi" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      "INSERT INTO users (name, email, password, phone) VALUES (?, ?, ?, ?)",
      [name, email, hashedPassword, phone || null]
    );

    console.log("User baru terdaftar:", result.insertId);
    res
      .status(201)
      .json({ message: "User berhasil terdaftar", userId: result.insertId });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email sudah terdaftar" });
    }
    console.error("Error registrasi:", error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email dan password harus diisi" });
    }

    const [rows] = await pool.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    const user = rows[0];

    if (!user) {
      return res.status(404).json({ message: "Email tidak terdaftar" });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Password salah" });
    }

    const payload = {
      id: user.id,
      email: user.email,
      name: user.name,
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "7d", // 7 hari untuk testing
    });

    res.status(200).json({
      message: "Login berhasil",
      token: token,
      userId: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
    });
  } catch (error) {
    console.error("Error login:", error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.execute(
      "SELECT id, name, email, phone, profile_picture, created_at FROM users WHERE id = ?",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    res.status(200).json({
      message: "Data profil berhasil diambil",
      user: rows[0],
    });
  } catch (error) {
    console.error("Error get profile:", error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, email, phone } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: "Nama dan email harus diisi" });
    }

    // Check if email already used by other user
    const [existingUser] = await pool.execute(
      "SELECT id FROM users WHERE email = ? AND id != ?",
      [email, userId]
    );

    if (existingUser.length > 0) {
      return res
        .status(409)
        .json({ message: "Email sudah digunakan oleh user lain" });
    }

    // Update user profile
    await pool.execute(
      "UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?",
      [name, email, phone || null, userId]
    );

    res.status(200).json({
      message: "Profile berhasil diupdate",
      user: { id: userId, name, email, phone },
    });
  } catch (error) {
    console.error("Error update profile:", error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

const uploadProfilePicture = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log("=== UPLOAD REQUEST ===");
    console.log("User ID:", userId);
    console.log("File received:", req.file);

    if (!req.file) {
      console.log("ERROR: No file in request");
      return res.status(400).json({ message: "Tidak ada file yang diupload" });
    }

    const filename = req.file.filename;
    const fileUrl = `/uploads/profiles/${filename}`;
    console.log("File URL:", fileUrl);

    // Get old profile picture
    const [oldData] = await pool.execute(
      "SELECT profile_picture FROM users WHERE id = ?",
      [userId]
    );

    // Update database with new profile picture
    await pool.execute("UPDATE users SET profile_picture = ? WHERE id = ?", [
      fileUrl,
      userId,
    ]);

    // Delete old profile picture if exists
    if (oldData.length > 0 && oldData[0].profile_picture) {
      const oldFilePath = path.join(
        __dirname,
        "../../public",
        oldData[0].profile_picture
      );
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    res.status(200).json({
      message: "Foto profil berhasil diupload",
      profile_picture: fileUrl,
    });
    console.log("=== UPLOAD SUCCESS ===");
  } catch (error) {
    console.error("=== UPLOAD ERROR ===");
    console.error("Error upload profile picture:", error);
    // Delete uploaded file if database update fails
    if (req.file) {
      const filePath = path.join(
        __dirname,
        "../../public/uploads/profiles",
        req.file.filename
      );
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

const updatePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Password lama dan baru harus diisi" });
    }

    // Get current password from database
    const [rows] = await pool.execute(
      "SELECT password FROM users WHERE id = ?",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    // Verify old password
    const isPasswordMatch = await bcrypt.compare(oldPassword, rows[0].password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Password lama tidak sesuai" });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.execute("UPDATE users SET password = ? WHERE id = ?", [
      hashedPassword,
      userId,
    ]);

    res.status(200).json({ message: "Password berhasil diubah" });
  } catch (error) {
    console.error("Error update password:", error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
  updatePassword,
};
