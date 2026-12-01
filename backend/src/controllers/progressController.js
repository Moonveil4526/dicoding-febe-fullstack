const db = require("../config/database");


const getUserProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      `SELECT 
        up.learning_data,
        up.streak,
        up.accumulated_streak,
        up.last_week_target_met,
        up.selected_days,
        up.selected_module,
        up.schedule_created_at,
        u.best_record
      FROM user_progress up
      LEFT JOIN users u ON up.user_id = u.id
      WHERE up.user_id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      
      await db.query(
        "INSERT INTO user_progress (user_id, learning_data, streak, accumulated_streak, selected_days, selected_module) VALUES (?, ?, ?, ?, ?, ?)",
        [userId, JSON.stringify({}), 0, 0, null, null]
      );

      return res.status(200).json({
        success: true,
        data: {
          learning_data: {},
          streak: 0,
          accumulated_streak: 0,
          total_streak: 0,
          best_record: 0,
          selected_days: null,
          selected_module: null,
        },
      });
    }

    const progress = rows[0];
    const currentStreak = progress.streak || 0;
    const accumulatedStreak = progress.accumulated_streak || 0;
    const totalStreak = accumulatedStreak + currentStreak;

    console.log(`📊 getUserProgress - userId: ${userId}, streak: ${currentStreak}, accumulated: ${accumulatedStreak}, best_record: ${progress.best_record}`);
    console.log(`📊 learning_data.learnedDays:`, JSON.parse(progress.learning_data || '{}').learnedDays);

    res.status(200).json({
      success: true,
      data: {
        learning_data:
          typeof progress.learning_data === "string"
            ? JSON.parse(progress.learning_data)
            : progress.learning_data,
        streak: currentStreak,
        accumulated_streak: accumulatedStreak,
        total_streak: totalStreak,
        last_week_target_met: progress.last_week_target_met || 0,
        best_record: progress.best_record || 0,
        selected_days: progress.selected_days,
        schedule_created_at: progress.schedule_created_at,
        selected_module: progress.selected_module,
      },
    });
  } catch (error) {
    console.error("Error getting user progress:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data progress",
    });
  }
};

const updateUserProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      learning_data,
      streak,
      best_record,
      selected_days,
      selected_module,
    } = req.body;

    const [existing] = await db.query(
      "SELECT id FROM user_progress WHERE user_id = ?",
      [userId]
    );

    if (existing.length === 0) {
      await db.query(
        "INSERT INTO user_progress (user_id, learning_data, streak, selected_days, selected_module) VALUES (?, ?, ?, ?, ?)",
        [
          userId,
          learning_data ? JSON.stringify(learning_data) : JSON.stringify({}),
          streak || 0,
          selected_days || null,
          selected_module || null,
        ]
      );
    } else {
      const updates = [];
      const values = [];

      if (learning_data !== undefined) {
        updates.push("learning_data = ?");
        values.push(JSON.stringify(learning_data));
      }
      if (streak !== undefined) {
        updates.push("streak = ?");
        values.push(streak);
      }
      if (selected_days !== undefined) {
        updates.push("selected_days = ?");
        values.push(selected_days);
        const [current] = await db.query(
          "SELECT selected_days, schedule_created_at, schedule_edit_count FROM user_progress WHERE user_id = ?",
          [userId]
        );

        if (current.length > 0 && selected_days) {
          const prevSelectedDays = current[0].selected_days;
          const hadSchedule = prevSelectedDays && prevSelectedDays.trim().length > 0 && prevSelectedDays !== "0";

          if (!hadSchedule) {
            // Pertama kali membuat jadwal (sebelumnya kosong)
            updates.push("schedule_created_at = NOW()");
            updates.push("schedule_edit_count = 0");
          } else {
            // Edit jadwal (sebelumnya sudah ada)
            const currentEditCount = current[0].schedule_edit_count || 0;
            updates.push("schedule_edit_count = ?");
            values.push(currentEditCount + 1);
          }
        }
      }
      if (selected_module !== undefined) {
        updates.push("selected_module = ?");
        values.push(selected_module);
      }

      if (updates.length > 0) {
        values.push(userId);
        await db.query(
          `UPDATE user_progress SET ${updates.join(", ")} WHERE user_id = ?`,
          values
        );
      }
    }

    if (best_record !== undefined) {
      await db.query("UPDATE users SET best_record = ? WHERE id = ?", [
        best_record,
        userId,
      ]);
    }

    res.status(200).json({
      success: true,
      message: "Progress berhasil diupdate",
    });
  } catch (error) {
    console.error("Error updating user progress:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengupdate progress",
    });
  }
};

const getUserSettings = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      "SELECT * FROM user_settings WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0) {
      await db.query(
        "INSERT INTO user_settings (user_id, notif_status) VALUES (?, ?)",
        [userId, "off"]
      );

      return res.status(200).json({
        success: true,
        data: {
          notif_status: "off",
          daily_modal_shown: null,
          today_learning_tracked: null,
        },
      });
    }

    const settings = rows[0];
    res.status(200).json({
      success: true,
      data: {
        notif_status: settings.notif_status,
        daily_modal_shown: settings.daily_modal_shown,
        today_learning_tracked: settings.today_learning_tracked,
      },
    });
  } catch (error) {
    console.error("Error getting user settings:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil settings",
    });
  }
};

const updateUserSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { notif_status, daily_modal_shown, today_learning_tracked } =
      req.body;

    const [existing] = await db.query(
      "SELECT id FROM user_settings WHERE user_id = ?",
      [userId]
    );

    if (existing.length === 0) {
      await db.query(
        "INSERT INTO user_settings (user_id, notif_status, daily_modal_shown, today_learning_tracked) VALUES (?, ?, ?, ?)",
        [
          userId,
          notif_status || "off",
          daily_modal_shown || null,
          today_learning_tracked || null,
        ]
      );
    } else {
      const updates = [];
      const values = [];

      if (notif_status !== undefined) {
        updates.push("notif_status = ?");
        values.push(notif_status);
      }
      if (daily_modal_shown !== undefined) {
        updates.push("daily_modal_shown = ?");
        values.push(daily_modal_shown);
      }
      if (today_learning_tracked !== undefined) {
        updates.push("today_learning_tracked = ?");
        values.push(today_learning_tracked);
      }

      if (updates.length > 0) {
        values.push(userId);
        await db.query(
          `UPDATE user_settings SET ${updates.join(", ")} WHERE user_id = ?`,
          values
        );
      }
    }

    res.status(200).json({
      success: true,
      message: "Settings berhasil diupdate",
    });
  } catch (error) {
    console.error("Error updating user settings:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengupdate settings",
    });
  }
};

const getLeaderboard = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT 
        u.id,
        u.name,
        u.profile_picture,
        COALESCE(u.best_record, 0) as streak
      FROM users u
      ORDER BY COALESCE(u.best_record, 0) DESC, u.name ASC
      LIMIT 5`,
      []
    );

    const leaderboard = rows.map((row, index) => ({
      rank: index + 1,
      userId: row.id,
      name: row.name,
      streak: row.streak || 0,
      initial: row.name ? row.name.charAt(0).toUpperCase() : "U",
      profile_picture: row.profile_picture || null,
    }));

    res.status(200).json({
      success: true,
      data: leaderboard,
    });
  } catch (error) {
    console.error("Error getting leaderboard:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil leaderboard",
    });
  }
};

const checkAndResetSchedule = async (userId) => {
  try {
    const [rows] = await db.query(
      "SELECT schedule_created_at, schedule_edit_count, streak, accumulated_streak, last_week_target_met, selected_days, learning_data FROM user_progress WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0 || !rows[0].schedule_created_at) {
      return; 
    }

    const scheduleDate = new Date(rows[0].schedule_created_at);
    const now = new Date();

    const diffTime = now - scheduleDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 7) {
      const selectedDays = rows[0].selected_days;
      const learningData =
        typeof rows[0].learning_data === "string"
          ? JSON.parse(rows[0].learning_data || "{}")
          : rows[0].learning_data || {};

      let targetDays = 0;
      if (
        selectedDays &&
        selectedDays.trim().length > 0 &&
        selectedDays !== "0"
      ) {
        targetDays = selectedDays
          .split(",")
          .filter((d) => d && d !== "0").length;
      }

      let learnedDays = 0;
      if (learningData.learnedDays && Array.isArray(learningData.learnedDays)) {
        learnedDays = learningData.learnedDays.filter((d) => d === true).length;
      }

      const currentStreak = rows[0].streak || 0;
      const accumulatedStreak = rows[0].accumulated_streak || 0;

      const targetMet = learnedDays >= targetDays && targetDays > 0;

      let newAccumulatedStreak = 0;
      let newLastWeekTargetMet = 0;

      if (targetMet) {
        newAccumulatedStreak = accumulatedStreak + currentStreak;
        newLastWeekTargetMet = 1;
        console.log(
          `✅ User ${userId} met target! ${learnedDays}/${targetDays} days. Accumulated streak: ${accumulatedStreak} + ${currentStreak} = ${newAccumulatedStreak}`
        );
      } else {
        newAccumulatedStreak = 0;
        newLastWeekTargetMet = 0;
        console.log(
          `❌ User ${userId} did NOT meet target. ${learnedDays}/${targetDays} days. Accumulated streak reset to 0`
        );
      }

      const newLearningData = {
        ...learningData,
        learnedDays: [false, false, false, false, false, false, false],
      };

      await db.query(
        `UPDATE user_progress SET 
          selected_days = NULL, 
          selected_module = NULL, 
          schedule_created_at = NULL, 
          schedule_edit_count = 0,
          streak = 0,
          accumulated_streak = ?,
          last_week_target_met = ?,
          learning_data = ?
        WHERE user_id = ?`,
        [
          newAccumulatedStreak,
          newLastWeekTargetMet,
          JSON.stringify(newLearningData),
          userId,
        ]
      );

      if (newAccumulatedStreak > 0) {
        await db.query(
          "UPDATE users SET best_record = GREATEST(COALESCE(best_record, 0), ?) WHERE id = ?",
          [newAccumulatedStreak, userId]
        );
      }

      console.log(
        `✅ Weekly reset for user ${userId}. New accumulated_streak: ${newAccumulatedStreak}`
      );
    }
  } catch (error) {
    console.error("Error checking schedule reset:", error);
  }
};


const getScheduleStatus = async (req, res) => {
  try {
    const userId = req.user.id;

    await checkAndResetSchedule(userId);

    const [rows] = await db.query(
      "SELECT selected_days, selected_module, schedule_created_at, schedule_edit_count FROM user_progress WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          hasSchedule: false,
          canEdit: false,
          selected_days: null,
          selected_module: null,
          schedule_created_at: null,
          schedule_edit_count: 0,
        },
      });
    }

    const progress = rows[0];
    const hasSchedule =
      progress.selected_days &&
      progress.selected_days.trim().length > 0 &&
      progress.selected_days !== "0";

    const canEdit = hasSchedule && (progress.schedule_edit_count || 0) < 1;

    if (hasSchedule && !progress.schedule_created_at) {
      await db.query(
        "UPDATE user_progress SET schedule_created_at = NOW() WHERE user_id = ?",
        [userId]
      );
      console.log(`✅ Set schedule_created_at for user ${userId}`);
    }

    res.status(200).json({
      success: true,
      data: {
        hasSchedule: !!hasSchedule,
        canEdit: canEdit,
        selected_days: progress.selected_days,
        selected_module: progress.selected_module,
        schedule_created_at: progress.schedule_created_at,
        schedule_edit_count: progress.schedule_edit_count || 0,
      },
    });
  } catch (error) {
    console.error("Error getting schedule status:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil status schedule",
    });
  }
};

// ===== UPDATE STREAK SAAT BUKA COURSE_DETAIL =====
// Ini adalah endpoint yang dipanggil saat user buka course_detail.html
const updateStreakOnCourse = async (req, res) => {
  try {
    const userId = req.user.id;

    console.log(`🔥 [updateStreakOnCourse] User ${userId} membuka course - updating streak...`);

    // Get current learning_data
    const [progressRows] = await db.query(
      "SELECT learning_data, streak FROM user_progress WHERE user_id = ?",
      [userId]
    );

    let learningData = {};
    if (progressRows.length > 0 && progressRows[0].learning_data) {
      learningData = typeof progressRows[0].learning_data === 'string' 
        ? JSON.parse(progressRows[0].learning_data) 
        : progressRows[0].learning_data;
    }

    // Initialize learnedDays if not exists
    if (!learningData.learnedDays || !Array.isArray(learningData.learnedDays)) {
      learningData.learnedDays = [false, false, false, false, false, false, false];
    }

    // Get today's day (Indonesia timezone)
    const nowUTC = new Date();
    const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const todayDay = indonesiaTime.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat

    console.log(`📅 Today day: ${todayDay} (0=Sun, 1=Mon, ..., 6=Sat)`);

    // Mark today as learned (streak nyala 🔥)
    const wasAlreadyLearned = learningData.learnedDays[todayDay];
    learningData.learnedDays[todayDay] = true;

    // Hitung streak (jumlah hari yang nyala)
    const currentStreak = learningData.learnedDays.filter(d => d === true).length;

    console.log(`📊 Day ${todayDay} marked as learned. Total streak: ${currentStreak} days`);
    console.log(`🗓️ learnedDays:`, learningData.learnedDays);

    // Update user_progress dengan learning_data dan streak yang baru
    await db.query(
      "UPDATE user_progress SET learning_data = ?, streak = ? WHERE user_id = ?",
      [JSON.stringify(learningData), currentStreak, userId]
    );

    console.log(`✅ Learning data updated for user ${userId}`);

    // Update best_record jika streak sekarang lebih tinggi
    const [userRows] = await db.query(
      "SELECT best_record FROM users WHERE id = ?",
      [userId]
    );
    const currentBestRecord = userRows.length > 0 ? (userRows[0].best_record || 0) : 0;
    
    if (currentStreak > currentBestRecord) {
      await db.query(
        "UPDATE users SET best_record = ? WHERE id = ?",
        [currentStreak, userId]
      );
      console.log(`🏆 New best record: ${currentStreak}`);
    }

    console.log(`✅ Streak updated: ${currentStreak} days`);

    res.status(200).json({
      success: true,
      message: "Streak berhasil diupdate",
      data: {
        streak: currentStreak,
        learnedDays: learningData.learnedDays,
        best_record: Math.max(currentStreak, currentBestRecord)
      }
    });

  } catch (error) {
    console.error("Error updating streak on course open:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengupdate streak"
    });
  }
};
// ===== END UPDATE STREAK =====

module.exports = {
  getUserProgress,
  updateUserProgress,
  getUserSettings,
  updateUserSettings,
  getLeaderboard,
  getScheduleStatus,
  checkAndResetSchedule,
  updateStreakOnCourse,
};
