const db = require("../config/database");

// Track module yang dibaca user
const trackModuleRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { course_id, module_number, total_modules } = req.body;

    if (!course_id || !module_number || !total_modules) {
      return res.status(400).json({
        success: false,
        message: "course_id, module_number, dan total_modules wajib diisi"
      });
    }

    // Get existing progress
    let [progressRows] = await db.execute(
      "SELECT modules_read, total_modules FROM developer_journey_completions WHERE user_id = ? AND journey_id = ?",
      [userId, course_id]
    );

    let modulesRead = [];
    
    if (progressRows.length > 0) {
      // Parse existing modules_read
      modulesRead = progressRows[0].modules_read ? JSON.parse(progressRows[0].modules_read) : [];
    }
    
    // Tambahkan module_number jika belum ada
    if (!modulesRead.includes(module_number)) {
      modulesRead.push(module_number);
      modulesRead.sort((a, b) => a - b); // Sort ascending
    }
    
    const progressPercent = (modulesRead.length / total_modules) * 100;
    
    // INSERT or UPDATE using ON DUPLICATE KEY UPDATE
    await db.execute(
      `INSERT INTO developer_journey_completions 
       (user_id, journey_id, modules_read, total_modules, progress_percent, created_at, updated_at, enrolling_times, study_duration) 
       VALUES (?, ?, ?, ?, ?, NOW(), NOW(), 1, 0)
       ON DUPLICATE KEY UPDATE 
       modules_read = ?, 
       progress_percent = ?, 
       total_modules = ?, 
       updated_at = NOW()`,
      [
        userId, course_id, JSON.stringify(modulesRead), total_modules, progressPercent,
        JSON.stringify(modulesRead), progressPercent, total_modules
      ]
    );

    console.log(`✅ Progress saved: user ${userId}, course ${course_id}, modules: ${modulesRead.join(',')}, progress: ${progressPercent.toFixed(2)}%`);

    res.status(200).json({
      success: true,
      message: "Progress berhasil disimpan",
      data: {
        modules_read: modulesRead,
        progress_percent: (modulesRead.length / total_modules) * 100
      }
    });

  } catch (error) {
    console.error("Error tracking module:", error);
    res.status(500).json({
      success: false,
      message: "Gagal menyimpan progress"
    });
  }
};

// Get progress user untuk course tertentu
const getCourseProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { course_id } = req.params;

    const [rows] = await db.execute(
      "SELECT * FROM developer_journey_completions WHERE user_id = ? AND journey_id = ?",
      [userId, course_id]
    );

    if (rows.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          modules_read: [],
          progress_percent: 0,
          total_modules: 0
        }
      });
    }

    const progress = rows[0];
    res.status(200).json({
      success: true,
      data: {
        modules_read: progress.modules_read ? JSON.parse(progress.modules_read) : [],
        progress_percent: progress.progress_percent || 0,
        total_modules: progress.total_modules || 0
      }
    });

  } catch (error) {
    console.error("Error getting course progress:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil progress"
    });
  }
};

// Get all progress user (untuk my_course.html)
const getAllUserProgress = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.execute(
      "SELECT journey_id, modules_read, progress_percent, total_modules FROM developer_journey_completions WHERE user_id = ?",
      [userId]
    );

    // Convert to object dengan journey_id sebagai key
    const progressMap = {};
    rows.forEach(row => {
      progressMap[row.journey_id] = {
        modules_read: row.modules_read ? JSON.parse(row.modules_read) : [],
        progress_percent: parseFloat(row.progress_percent) || 0,
        total_modules: row.total_modules || 0
      };
    });

    res.status(200).json({
      success: true,
      data: progressMap
    });

  } catch (error) {
    console.error("Error getting all user progress:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil progress"
    });
  }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🔧 getDashboardStats called for userId: ${userId}`);

    // Setup timezone dan date ranges untuk semua query
    const now = new Date();
    const jakartaOffset = 7 * 60; // UTC+7
    const jakartaTime = new Date(now.getTime() + (jakartaOffset * 60 * 1000));
    const todayStr = jakartaTime.toISOString().split('T')[0];
    
    const sixDaysAgo = new Date(jakartaTime);
    sixDaysAgo.setDate(jakartaTime.getDate() - 6);
    const sixDaysAgoStr = sixDaysAgo.toISOString().split('T')[0];
    
    const sevenDaysAgo = new Date(jakartaTime);
    sevenDaysAgo.setDate(jakartaTime.getDate() - 7);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];
    
    const thirteenDaysAgo = new Date(jakartaTime);
    thirteenDaysAgo.setDate(jakartaTime.getDate() - 13);
    const thirteenDaysAgoStr = thirteenDaysAgo.toISOString().split('T')[0];
    
    console.log('📅 Dashboard Stats Date Range (Jakarta Timezone):');
    console.log(`   This Week: ${sixDaysAgoStr} to ${todayStr}`);
    console.log(`   Last Week: ${thirteenDaysAgoStr} to ${sevenDaysAgoStr}`);

    // 1. Total courses yang di-enroll
    const [coursesRows] = await db.execute(
      "SELECT COUNT(DISTINCT journey_id) as total_courses FROM developer_journey_completions WHERE user_id = ?",
      [userId]
    );
    const totalCourses = coursesRows[0]?.total_courses || 0;
    
    // Kursus yang di-enroll minggu ini (created_at dalam 7 hari terakhir)
    const [thisWeekCoursesRows] = await db.execute(
      `SELECT COUNT(DISTINCT journey_id) as courses_this_week 
       FROM developer_journey_completions 
       WHERE user_id = ? AND DATE(created_at) >= ? AND DATE(created_at) <= ?`,
      [userId, sixDaysAgoStr, todayStr]
    );
    const coursesThisWeek = thisWeekCoursesRows[0]?.courses_this_week || 0;
    
    // Kursus yang di-enroll minggu lalu
    const [lastWeekCoursesRows] = await db.execute(
      `SELECT COUNT(DISTINCT journey_id) as courses_last_week 
       FROM developer_journey_completions 
       WHERE user_id = ? AND DATE(created_at) >= ? AND DATE(created_at) < ?`,
      [userId, thirteenDaysAgoStr, sevenDaysAgoStr]
    );
    const coursesLastWeek = lastWeekCoursesRows[0]?.courses_last_week || 0;
    
    // Hitung persentase perubahan kursus
    let coursesChangePercent = 0;
    if (coursesLastWeek > 0) {
      coursesChangePercent = Math.round(((coursesThisWeek - coursesLastWeek) / coursesLastWeek) * 100);
    } else if (coursesThisWeek > 0) {
      coursesChangePercent = 100;
    }
    
    console.log(`📊 Kursus - This Week: ${coursesThisWeek}, Last Week: ${coursesLastWeek}, Change: ${coursesChangePercent}%`);

    // 2. Total courses dengan progress 100% (Submission)
    const [completedRows] = await db.execute(
      "SELECT COUNT(*) as completed_courses FROM developer_journey_completions WHERE user_id = ? AND progress_percent = 100",
      [userId]
    );
    const completedCourses = completedRows[0]?.completed_courses || 0;

    // 3. Total modul yang sudah dibuka/dibaca
    const [progressRows] = await db.execute(
      "SELECT modules_read FROM developer_journey_completions WHERE user_id = ? AND modules_read IS NOT NULL",
      [userId]
    );
    
    let totalModulesRead = 0;
    progressRows.forEach(row => {
      if (row.modules_read) {
        try {
          const modulesArray = JSON.parse(row.modules_read);
          totalModulesRead += Array.isArray(modulesArray) ? modulesArray.length : 0;
        } catch (e) {
          console.error("Error parsing modules_read:", row.modules_read, e.message);
        }
      }
    });

    // 4. Total jam belajar mingguan (dari learning_time_logs)
    // Query dengan GROUP BY untuk aggregate semua records
    const [learningTimeRows] = await db.execute(
      `SELECT 
        SUM(duration_seconds) as total_seconds,
        COUNT(DISTINCT date) as day_count
       FROM learning_time_logs 
       WHERE user_id = ? 
       AND date >= ? 
       AND date <= ?`,
      [userId, sixDaysAgoStr, todayStr]
    );
    
    const totalSeconds = parseInt(learningTimeRows[0]?.total_seconds) || 0;
    const dayCount = learningTimeRows[0]?.day_count || 0;
    const totalHours = totalSeconds / 3600; // Tidak perlu bulatkan, biar frontend yang handle
    
    console.log(`📊 This Week Learning Time:`);
    console.log(`   Total Seconds: ${totalSeconds}, Days: ${dayCount}, Hours: ${totalHours.toFixed(2)}`);

    // 5. Query LAST WEEK untuk perbandingan
    const [lastWeekTimeRows] = await db.execute(
      `SELECT SUM(duration_seconds) as total_seconds
       FROM learning_time_logs 
       WHERE user_id = ? 
       AND date >= ? 
       AND date < ?`,
      [userId, thirteenDaysAgoStr, sevenDaysAgoStr]
    );
    
    const lastWeekSeconds = parseInt(lastWeekTimeRows[0]?.total_seconds) || 0;
    const lastWeekHours = lastWeekSeconds / 3600;
    
    console.log(`📊 Last Week Learning Time: ${lastWeekSeconds}s = ${lastWeekHours.toFixed(2)}h`);

    // Hitung persentase perubahan jam belajar
    // HANYA HITUNG jika sudah >= 60 detik (1 menit)
    let hoursChangePercent = 0;
    if (totalSeconds >= 60) {
      if (lastWeekHours > 0) {
        hoursChangePercent = Math.round(((totalHours - lastWeekHours) / lastWeekHours) * 100);
      } else if (totalHours > 0) {
        hoursChangePercent = 100; // Naik 100% jika minggu lalu 0
      }
    }
    // Jika < 60 detik, persentase tetap 0%
    
    console.log(`📊 Hours Change: ${hoursChangePercent}% (This: ${totalSeconds}s = ${totalHours}h, Last: ${lastWeekHours.toFixed(2)}h)`);

    // 6. Total modul minggu lalu dengan timezone Indonesia
    const [lastWeekProgressSnapshot] = await db.execute(
      `SELECT modules_read FROM developer_journey_completions 
       WHERE user_id = ? AND updated_at >= ? AND updated_at < ?`,
      [userId, thirteenDaysAgoStr + ' 00:00:00', sevenDaysAgoStr + ' 23:59:59']
    );
    
    let lastWeekModulesRead = 0;
    lastWeekProgressSnapshot.forEach(row => {
      if (row.modules_read) {
        try {
          const modulesArray = JSON.parse(row.modules_read);
          lastWeekModulesRead += Array.isArray(modulesArray) ? modulesArray.length : 0;
        } catch (e) {
          console.error("Error parsing last week modules_read:", row.modules_read, e.message);
        }
      }
    });

    let modulesChangePercent = 0;
    if (lastWeekModulesRead > 0) {
      modulesChangePercent = Math.round(((totalModulesRead - lastWeekModulesRead) / lastWeekModulesRead) * 100);
    } else if (totalModulesRead > 0 && totalModulesRead >= 1) {
      // HANYA 100% jika minimal sudah 1 modul dibaca
      modulesChangePercent = 100;
    }
    // Jika 0 modul, persentase tetap 0%

    console.log('📊 DASHBOARD STATS RESULT:');
    console.log(`   Kursus: ${totalCourses} (This Week: ${coursesThisWeek}, Last Week: ${coursesLastWeek}, Change: ${coursesChangePercent}%)`);
    console.log(`   Modul Minggu Ini: ${totalModulesRead}, Minggu Lalu: ${lastWeekModulesRead}, Change: ${modulesChangePercent}%`);
    console.log(`   Jam Belajar: ${totalHours}h (${totalSeconds}s = ${Math.floor(totalSeconds / 60)} menit), Change: ${hoursChangePercent}%`);

    res.status(200).json({
      success: true,
      data: {
        total_courses: totalCourses,
        completed_courses: completedCourses,
        total_modules_read: totalModulesRead,
        total_hours_weekly: totalHours,
        total_seconds_weekly: totalSeconds, // Total detik untuk perhitungan menit yang akurat
        courses_change_percent: coursesChangePercent, // Persentase perubahan kursus
        hours_change_percent: hoursChangePercent, // Persentase perubahan jam belajar
        modules_change_percent: modulesChangePercent // Persentase perubahan modul
      }
    });

  } catch (error) {
    console.error("Error getting dashboard stats:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil statistik"
    });
  }
};

module.exports = {
  trackModuleRead,
  getCourseProgress,
  getAllUserProgress,
  getDashboardStats
};
