const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const pool = require("./src/config/database");

const userRoutes = require("./src/routes/userRoutes");
const attendanceRoutes = require("./src/routes/attendanceRoutes");
const progressRoutes = require("./src/routes/progressRoutes");
const courseRoutes = require("./src/routes/courseRoutes");
const learningTimeRoutes = require("./src/routes/learningTimeRoutes");
const courseProgressRoutes = require("./src/routes/courseProgressRoutes");

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(`📡 REQUEST MASUK: ${req.method} ${req.url}`);
  next();
});

app.use(express.static(path.join(__dirname, "../public")));
app.use(express.static(path.join(__dirname, "public")));

app.use("/api", userRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/user", progressRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/learning-time", learningTimeRoutes);
app.use("/api/course-progress", courseProgressRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

if (!process.env.VERCEL) {
  app.listen(port, async () => {
    try {
      await pool.query("SELECT 1");
      console.log("Koneksi ke database MySQL berhasil.");
      console.log(`Server berjalan di http://localhost:${port}`);
    } catch (error) {
      console.error("Gagal koneksi ke database:", error.message);
    }
  });
}

module.exports = app;