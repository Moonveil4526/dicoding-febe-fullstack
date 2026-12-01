const pool = require("../config/database");

// ==================================================
// FUNGSI 1: AMBIL SEMUA KURSUS (My Course)
// ==================================================
const getAllCourses = async (req, res) => {
  try {
    const userId = req.user ? req.user.id : 0;

    const query = `
      SELECT 
        j.id, 
        j.name AS title, 
        j.summary AS description, 
        j.difficulty, 
        j.logo_path,
        j.status,
        (SELECT COUNT(*) FROM developer_journey_tutorials t WHERE t.developer_journey_id = j.id) AS total_modules,
        (SELECT COUNT(*) FROM developer_journey_completions c WHERE c.journey_id = j.id AND c.user_id = ?) AS is_started
      FROM developer_journeys j
      -- WHERE j.status = 1 
    `;

    const [rows] = await pool.execute(query, [userId]);

    // Get progress data dari developer_journey_completions
    const [progressRows] = await pool.execute(
      "SELECT journey_id, progress_percent, modules_read FROM developer_journey_completions WHERE user_id = ?",
      [userId]
    );

    const progressMap = {};
    progressRows.forEach(row => {
      const modulesReadArray = row.modules_read ? JSON.parse(row.modules_read) : [];
      console.log(`📊 Progress for journey ${row.journey_id}: ${row.progress_percent}%, modules_read=${row.modules_read}, parsed=[${modulesReadArray}]`);
      progressMap[row.journey_id] = {
        progress_percent: parseFloat(row.progress_percent) || 0,
        modules_read: modulesReadArray
      };
    });

    // Get all tutorials/modules for each course
    const courses = [];
    for (const row of rows) {
      let levelText = 'Beginner';
      if (row.difficulty >= 20) levelText = 'Intermediate';
      if (row.difficulty >= 30) levelText = 'Advanced';

      // Get modules for this course
      const [modules] = await pool.execute(
        `SELECT id, title, position 
         FROM developer_journey_tutorials 
         WHERE developer_journey_id = ? 
         ORDER BY position ASC`,
        [row.id]
      );

      // Gunakan progress dari course_progress table
      const userProgress = progressMap[row.id];
      let progressPercent = userProgress ? userProgress.progress_percent : 0;
      let modulesRead = userProgress ? userProgress.modules_read : [];
      let btnText = progressPercent > 0 ? 'Lanjutkan Belajar' : 'Mulai Belajar';
      
      // DEBUG: Log courses with progress
      if (progressPercent > 0 && progressPercent < 100) {
        console.log(`🔍 Course ${row.id} (${row.name}): ${progressPercent}% | modulesRead type: ${typeof modulesRead}, value:`, modulesRead);
      }

      const iconUrl = row.logo_path 
        ? row.logo_path 
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(row.title)}&background=random&color=fff`;

      // Calculate progress for each module
      // NOTE: modulesRead contains POSITION numbers (1,2,3...), NOT module IDs
      const modulesWithProgress = modules.map((module, index) => {
        const modulePosition = module.position || (index + 1);
        const isRead = modulesRead.includes(modulePosition);
        const moduleProgress = isRead ? 100 : 0;
        
        return {
          id: module.id,
          title: module.title,
          position: modulePosition,
          progress_percent: moduleProgress
        };
      });

      courses.push({
        id: row.id,
        title: row.title,
        description: row.description,
        level: levelText,
        total_modules: row.total_modules || 0,
        progress_percent: Math.round(progressPercent),
        btn_text: btnText,
        icon_url: iconUrl,
        modules: modulesWithProgress
      });
    }

    res.status(200).json({
      success: true,
      data: courses
    });

  } catch (error) {
    console.error("❌ Error fetching courses:", error);
    res.status(500).json({ message: "Server Error saat mengambil kursus." });
  }
};

// ==================================================
// FUNGSI 2: AMBIL DETAIL KURSUS (Course Detail)
// ==================================================
const getCourseDetail = async (req, res) => {
  try {
    const { id } = req.params;
    
    // 1. Ambil Info Utama Kursus
    const [journey] = await pool.execute(
      `SELECT id, name AS title, COALESCE(description, summary) as description, difficulty, logo_path 
       FROM developer_journeys WHERE id = ?`, 
      [id]
    );

    if (journey.length === 0) {
      return res.status(404).json({ message: "Kursus tidak ditemukan" });
    }

    // 2. Ambil Daftar Materi (Tutorials)
    const [tutorials] = await pool.execute(
      `SELECT id, title, content, position 
       FROM developer_journey_tutorials 
       WHERE developer_journey_id = ? 
       ORDER BY position ASC`, 
      [id]
    );

    const courseData = {
      ...journey[0],
      modules: tutorials,
      total_modules: tutorials.length
    };

    res.status(200).json({
      success: true,
      data: courseData
    });

  } catch (error) {
    console.error("Error fetching course detail:", error);
    res.status(500).json({ message: "Server Error saat mengambil detail." });
  }
};

// EKSPOR KEDUA FUNGSI (PENTING!)
module.exports = { getAllCourses, getCourseDetail };