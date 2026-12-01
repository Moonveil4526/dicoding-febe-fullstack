const pool = require("../config/database");


function isWeekEnded(scheduleCreatedAt) {
  if (!scheduleCreatedAt) return false;
  
  const created = new Date(scheduleCreatedAt);
  const now = new Date();
  
  
  const diffTime = now.getTime() - created.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays >= 7;
}

async function checkAndResetStreakIfFailed(userId) {
  try {
    const [rows] = await pool.execute(
      `SELECT 
        up.selected_days, 
        up.schedule_created_at, 
        up.learning_data,
        up.streak,
        up.accumulated_streak
      FROM user_progress up
      WHERE up.user_id = ?`,
      [userId]
    );
    
    if (rows.length === 0) return;
    
    const schedule = rows[0];
    const scheduleCreatedAt = schedule.schedule_created_at;
    
    // Cek apakah minggu sudah berakhir
    if (!isWeekEnded(scheduleCreatedAt)) return;
    
    // Parse learning_data
    let learningData = {};
    if (schedule.learning_data) {
      learningData = typeof schedule.learning_data === 'string' 
        ? JSON.parse(schedule.learning_data) 
        : schedule.learning_data;
    }
    
    // Hitung target hari
    let targetDays = 0;
    if (schedule.selected_days) {
      const days = schedule.selected_days.split(',').filter(d => d.trim() !== '' && d !== '0');
      targetDays = days.length;
    }
    
    const currentStreak = schedule.streak || 0;
    
    console.log(`🔍 Week ended check: target=${targetDays}, current streak=${currentStreak}`);
    
    // Jika user GAGAL mencapai target
    if (currentStreak < targetDays) {
      console.log(`❌ User gagal mencapai target! Resetting streak dan accumulated_streak to 0`);
      
      // Reset streak dan accumulated_streak jadi 0
      // Reset learnedDays
      learningData.learnedDays = [false, false, false, false, false, false, false];
      
      await pool.execute(
        `UPDATE user_progress 
         SET streak = 0, 
             accumulated_streak = 0, 
             learning_data = ?,
             schedule_created_at = NOW()
         WHERE user_id = ?`,
        [JSON.stringify(learningData), userId]
      );
      
      // TIDAK reset best_record - tetap simpan rekor terbaik
      console.log(`✅ Streak reset to 0 for user ${userId}, best_record tetap disimpan`);
    } else {
      // User mencapai target, hanya reset minggu (sudah dihandle di checkIn)
      console.log(`✅ User mencapai target, streak tetap berlanjut`);
    }
  } catch (error) {
    console.error('Error checking streak reset:', error);
  }
}

const checkIn = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, date } = req.body;

    // Cek dan reset streak jika minggu berakhir dan gagal target
    await checkAndResetStreakIfFailed(userId);

    const [scheduleCheck] = await pool.execute(
      "SELECT selected_days, schedule_created_at FROM user_progress WHERE user_id = ?",
      [userId]
    );

    if (
      scheduleCheck.length === 0 ||
      !scheduleCheck[0].selected_days ||
      !scheduleCheck[0].schedule_created_at
    ) {
      return res.status(400).json({
        message:
          "Anda belum mengatur jadwal belajar. Silakan atur jadwal terlebih dahulu di Dashboard.",
        requireSchedule: true,
      });
    }

    // Use Indonesia timezone (WIB = UTC+7) for check-in date
    let checkInDate;
    if (date) {
      checkInDate = date;
    } else {
      const nowUTC = new Date();
      const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
      const year = indonesiaTime.getFullYear();
      const month = String(indonesiaTime.getMonth() + 1).padStart(2, '0');
      const day = String(indonesiaTime.getDate()).padStart(2, '0');
      checkInDate = `${year}-${month}-${day}`;
    }

    const now = new Date().toTimeString().split(" ")[0];

    const query = `
            INSERT INTO attendance (user_id, date, check_in_time, status)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE check_in_time = ?, status = ?
        `;

    await pool.execute(query, [
      userId,
      checkInDate,
      now,
      status || "present",
      now,
      status || "present",
    ]);

    console.log(`✅ Check-in recorded for user ${userId} on ${checkInDate}`);
    console.log(`ℹ️ Note: Check-in TIDAK mengupdate streak. Streak hanya update saat buka course_detail.html`);

    // TIDAK UPDATE LEARNING_DATA atau STREAK
    // Check-in hanya untuk attendance history di kalender
    // Streak hanya diupdate saat user membuka course_detail.html

    res.status(201).json({ 
      message: "Berhasil absen hari ini!",
      note: "Check-in berhasil dicatat di kalender. Streak akan update otomatis saat Anda membuka halaman belajar (course detail)"
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// Function to calculate streak from learnedDays array
function calculateStreakFromLearnedDays(learnedDays, todayDayNum) {
  if (!Array.isArray(learnedDays) || learnedDays.length !== 7) {
    return 0;
  }

  // Hitung SEMUA api yang nyala (true) di minggu ini
  let streak = 0;
  
  for (let i = 0; i < 7; i++) {
    if (learnedDays[i] === true) {
      streak++;
    }
  }
  
  console.log(`📊 Streak calculation: learnedDays=${JSON.stringify(learnedDays)}, total api nyala=${streak}`);
  
  return streak;
}

const getHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { month, year } = req.query;


    let query = `SELECT id, user_id, DATE_FORMAT(date, '%Y-%m-%d') as date, check_in_time, status, created_at FROM attendance WHERE user_id = ?`;
    const params = [userId];

    if (month && year) {
      query += ` AND MONTH(date) = ? AND YEAR(date) = ?`;
      params.push(month, year);
    }

    query += ` ORDER BY date DESC`;

    const [rows] = await pool.execute(query, params);

    res.status(200).json({
      data: rows,
      total_attendance: rows.length,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};


const getStreak = async (req, res) => {
  try {
    const userId = req.user.id;


    const [rows] = await pool.execute(
      "SELECT date FROM attendance WHERE user_id = ? ORDER BY date DESC",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(200).json({
        currentStreak: 0,
        bestRecord: 0,
      });
    }

    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checkDate = new Date(today);
    const attendanceDates = rows.map((row) => {
      const d = new Date(row.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    });


    while (true) {
      const checkTime = checkDate.getTime();

      if (attendanceDates.includes(checkTime)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        
        if (currentStreak > 0 || checkTime !== today.getTime()) {
          break;
        }
        checkDate.setDate(checkDate.getDate() - 1);
      }

      
      if (currentStreak > 365) break;
    }


    let bestStreak = 0;
    let tempStreak = 0;
    let prevDate = null;

    for (let i = 0; i < rows.length; i++) {
      const currentDate = new Date(rows[i].date);
      currentDate.setHours(0, 0, 0, 0);

      if (prevDate === null) {
        tempStreak = 1;
      } else {
        const diffTime = prevDate.getTime() - currentDate.getTime();
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        if (diffDays === 1) {
          tempStreak++;
        } else {
          if (tempStreak > bestStreak) {
            bestStreak = tempStreak;
          }
          tempStreak = 1;
        }
      }

      prevDate = currentDate;
    }

    if (tempStreak > bestStreak) {
      bestStreak = tempStreak;
    }

    if (currentStreak > bestStreak) {
      bestStreak = currentStreak;
    }

    await pool.execute("UPDATE users SET best_streak = ? WHERE id = ?", [
      bestStreak,
      userId,
    ]);

    res.status(200).json({
      currentStreak,
      bestRecord: bestStreak,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};

module.exports = { checkIn, getHistory, getStreak };
