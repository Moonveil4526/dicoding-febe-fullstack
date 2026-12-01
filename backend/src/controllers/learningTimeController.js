const pool = require("../config/database");

// Simpan waktu belajar
const saveLearningTime = async (req, res) => {
  try {
    const { course_id, duration_seconds } = req.body;
    const userId = req.user.id;
    
    // Gunakan waktu server Node.js dengan offset timezone Indonesia (+7 jam)
    const now = new Date();
    const jakartaOffset = 7 * 60; // WIB = UTC+7
    const jakartaTime = new Date(now.getTime() + (jakartaOffset * 60 * 1000));
    const today = jakartaTime.toISOString().split('T')[0]; // YYYY-MM-DD

    console.log('💾 Saving learning time:', { userId, course_id, duration_seconds, today, serverTime: now.toISOString(), jakartaTime: jakartaTime.toISOString() });

    if (!course_id || !duration_seconds) {
      return res.status(400).json({ 
        success: false, 
        message: "course_id dan duration_seconds harus diisi" 
      });
    }

    // Insert atau update (accumulate) duration
    const query = `
      INSERT INTO learning_time_logs (user_id, course_id, date, duration_seconds)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE 
        duration_seconds = duration_seconds + VALUES(duration_seconds),
        updated_at = CURRENT_TIMESTAMP
    `;

    const [result] = await pool.execute(query, [userId, course_id, today, duration_seconds]);
    console.log('✅ Learning time saved:', result);

    res.status(200).json({
      success: true,
      message: "Waktu belajar berhasil disimpan",
      data: {
        course_id,
        duration_seconds,
        date: today
      }
    });

  } catch (error) {
    console.error("❌ Error saving learning time:", error);
    res.status(500).json({ 
      success: false, 
      message: "Gagal menyimpan waktu belajar" 
    });
  }
};

// Ambil data waktu belajar 7 hari terakhir untuk bar chart
const getLearningTimeWeekly = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Hitung tanggal 7 hari terakhir dengan timezone Indonesia (+7)
    const now = new Date();
    const jakartaOffset = 7 * 60;
    const jakartaTime = new Date(now.getTime() + (jakartaOffset * 60 * 1000));
    const todayStr = jakartaTime.toISOString().split('T')[0];
    
    const sixDaysAgo = new Date(jakartaTime);
    sixDaysAgo.setDate(jakartaTime.getDate() - 6);
    const sixDaysAgoStr = sixDaysAgo.toISOString().split('T')[0];

    // Query untuk 7 hari terakhir dengan format yang benar untuk Jakarta timezone
    const query = `
      SELECT 
        DATE(date) as date,
        DAYNAME(date) as day_name,
        SUM(duration_seconds) as total_seconds
      FROM learning_time_logs
      WHERE user_id = ? 
        AND date >= ?
        AND date <= ?
      GROUP BY DATE(date), DAYNAME(date)
      ORDER BY date ASC
    `;

    const [rows] = await pool.execute(query, [userId, sixDaysAgoStr, todayStr]);
    
    console.log('📊 Weekly learning time query result:', rows);
    console.log('📅 Date range:', sixDaysAgoStr, 'to', todayStr, '(Jakarta time)');

    // Format data untuk chart dengan konversi timezone yang benar
    const chartData = rows.map(row => {
      // row.date dari MySQL adalah Date object yang perlu dikonversi ke Jakarta timezone
      // MySQL mengembalikan date sebagai UTC, tapi kita simpan sebagai local date (2025-12-08)
      // Jadi kita perlu tambahkan offset Jakarta (+7 jam) untuk mendapatkan tanggal yang benar
      const dateObj = new Date(row.date);
      const jakartaOffset = 7 * 60; // 7 jam dalam menit
      const jakartaDate = new Date(dateObj.getTime() + (jakartaOffset * 60 * 1000));
      const dateStr = jakartaDate.toISOString().split('T')[0];
      
      return {
        date: dateStr,
        day: row.day_name,
        total_seconds: row.total_seconds,
        minutes: Math.round(row.total_seconds / 60),
        hours: (row.total_seconds / 3600).toFixed(2)
      };
    });
    
    console.log('📈 Formatted chart data:', chartData);

    res.status(200).json({
      success: true,
      data: chartData
    });

  } catch (error) {
    console.error("❌ Error fetching weekly learning time:", error);
    res.status(500).json({ 
      success: false, 
      message: "Gagal mengambil data waktu belajar" 
    });
  }
};

// Ambil total waktu belajar hari ini
const getTodayLearningTime = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const jakartaOffset = 7 * 60;
    const jakartaTime = new Date(now.getTime() + (jakartaOffset * 60 * 1000));
    const today = jakartaTime.toISOString().split('T')[0];

    const query = `
      SELECT SUM(duration_seconds) as total_seconds
      FROM learning_time_logs
      WHERE user_id = ? AND date = ?
    `;

    const [rows] = await pool.execute(query, [userId, today]);
    const totalSeconds = rows[0]?.total_seconds || 0;

    res.status(200).json({
      success: true,
      data: {
        total_seconds: totalSeconds,
        total_minutes: Math.round(totalSeconds / 60),
        total_hours: (totalSeconds / 3600).toFixed(2)
      }
    });

  } catch (error) {
    console.error("❌ Error fetching today learning time:", error);
    res.status(500).json({ 
      success: false, 
      message: "Gagal mengambil data waktu belajar hari ini" 
    });
  }
};

module.exports = {
  saveLearningTime,
  getLearningTimeWeekly,
  getTodayLearningTime
};
