const API_BASE_URL = "/api/user";


let progressCache = null;
let settingsCache = null;


function getAuthToken() {
  return localStorage.getItem("token");
}


async function apiCall(endpoint, method = "GET", data = null) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("No authentication token found");
  }

  const options = {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  };

  if (data && method !== "GET") {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

  if (!response.ok) {
    throw new Error(`API call failed: ${response.statusText}`);
  }

  return await response.json();
}


async function getUserProgress(useCache = true) {
  if (useCache && progressCache) {
    return progressCache;
  }

  try {
    const response = await apiCall("/progress", "GET");
    progressCache = response.data;
    console.log("✅ Progress loaded:", progressCache);
    return response.data;
  } catch (error) {
    console.error("Error getting user progress:", error);
    return {
      learning_data: {},
      best_record: 0,
      selected_days: "",
      selected_module: "1",
    };
  }
}


async function updateUserProgress(data) {
  try {
    const response = await apiCall("/progress", "POST", data);
    progressCache = { ...progressCache, ...data };
    console.log("✅ User progress updated:", data);
    return response;
  } catch (error) {
    console.error("❌ Error updating user progress:", error);
    throw error;
  }
}


async function getLearningActivity() {
  const progress = await getUserProgress();
  const learningData = progress.learning_data || {};
  // Tambahkan streak dari database ke learning_data
  learningData.streak = progress.streak || 0;
  return learningData;
}

async function saveLearningActivity(learningData) {
  return await updateUserProgress({ learning_data: learningData });
}


async function getBestRecord() {
  const progress = await getUserProgress();
  return progress.best_record || 0;
}


async function saveBestRecord(record) {
  return await updateUserProgress({ best_record: record });
}


async function getCurrentStreak() {
  const progress = await getUserProgress();
  return progress.streak || 0;
}


async function saveCurrentStreak(streakValue) {
  return await updateUserProgress({ streak: streakValue });
}


async function getScheduleSettings() {
  const progress = await getUserProgress();
  return {
    selectedDays: progress.selected_days || 0,
    selectedModule: progress.selected_module || "1",
  };
}


async function saveScheduleSettings(selectedDays, selectedModule) {
  return await updateUserProgress({
    selected_days: selectedDays,
    selected_module: selectedModule,
  });
}


async function getUserSettings(useCache = true) {
  if (useCache && settingsCache) {
    return settingsCache;
  }

  try {
    const response = await apiCall("/settings", "GET");
    settingsCache = response.data;
    return response.data;
  } catch (error) {
    console.error("Error getting user settings:", error);
    return {
      notif_status: "off",
      daily_modal_shown: null,
      today_learning_tracked: null,
    };
  }
}


async function updateUserSettings(data) {
  try {
    await apiCall("/settings", "POST", data);

    settingsCache = { ...settingsCache, ...data };
    return true;
  } catch (error) {
    console.error("Error updating user settings:", error);
    return false;
  }
}


async function getNotificationStatus() {
  const settings = await getUserSettings();
  return settings.notif_status || "off";
}


async function saveNotificationStatus(status) {
  return await updateUserSettings({ notif_status: status });
}


async function isModalShownToday() {
  const settings = await getUserSettings();
  const today = new Date().toISOString().split("T")[0];
  return settings.daily_modal_shown === today;
}


async function markModalShown() {
  const today = new Date().toISOString().split("T")[0];
  return await updateUserSettings({ daily_modal_shown: today });
}


async function isLearningTrackedToday() {
  const settings = await getUserSettings();
  const today = new Date().toISOString().split("T")[0];
  return settings.today_learning_tracked === today;
}

async function markLearningTracked() {
  const today = new Date().toISOString().split("T")[0];
  return await updateUserSettings({ today_learning_tracked: today });
}



async function getDailyCheckInData() {
  
  const token = getAuthToken();
  if (!token) return {};

  try {
    const today = new Date();
    const month = today.getMonth(); // 0-11
    const year = today.getFullYear();

    const response = await fetch(
      `/api/attendance/history?month=${
        month + 1
      }&year=${year}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) return {};

    const result = await response.json();
    const attendanceData = result.data || [];

  
    const checkInData = {};
    attendanceData.forEach((record) => {
      checkInData[record.check_in_date] = {
        status: record.status,
        timestamp: record.created_at,
      };
    });

    return checkInData;
  } catch (error) {
    console.error("Error getting check-in data:", error);
    return {};
  }
}


function clearCache() {
  progressCache = null;
  settingsCache = null;
}


async function refreshCache() {
  progressCache = null;
  settingsCache = null;
  try {
    await Promise.all([getUserProgress(false), getUserSettings(false)]);
    console.log("✅ Cache refreshed successfully");
    return true;
  } catch (error) {
    console.error("❌ Failed to refresh cache:", error);
    return false;
  }
}


function getUserItem(key, defaultValue) {
  if (!progressCache && !settingsCache) {
    console.warn(
      "Cache not initialized. Call refreshCache() first or use async functions."
    );
    return defaultValue;
  }


  switch (key) {
    case "learningActivity":
      return progressCache?.learning_data || defaultValue;
    case "bestRecord":
      return progressCache?.best_record?.toString() || defaultValue;
    case "selectedDays":
      return progressCache?.selected_days?.toString() || defaultValue;
    case "selectedModule":
      return progressCache?.selected_module || defaultValue;
    case "notifStatus":
      return settingsCache?.notif_status || defaultValue;
    case "dailyModalShown":
      return settingsCache?.daily_modal_shown || defaultValue;
    case "todayLearningTracked":
      return settingsCache?.today_learning_tracked || defaultValue;
    case "dailyCheckInData":

      return defaultValue;
    case "learnedDays":

      return defaultValue;
    default:
      console.warn(`Unknown key: ${key}`);
      return defaultValue;
  }
}

function setUserItem(key, value) {

  switch (key) {
    case "learningActivity":
      saveLearningActivity(value).catch((err) =>
        console.error("Error saving learning activity:", err)
      );
      break;
    case "bestRecord":
      saveBestRecord(parseInt(value) || 0).catch((err) =>
        console.error("Error saving best record:", err)
      );
      break;
    case "selectedDays":
    case "selectedModule":
      const days =
        key === "selectedDays"
          ? parseInt(value) || 0
          : progressCache?.selected_days || 0;
      const module =
        key === "selectedModule"
          ? value
          : progressCache?.selected_module || "1";
      saveScheduleSettings(days, module).catch((err) =>
        console.error("Error saving schedule:", err)
      );
      break;
    case "notifStatus":
      saveNotificationStatus(value).catch((err) =>
        console.error("Error saving notification:", err)
      );
      break;
    case "dailyModalShown":
      markModalShown().catch((err) =>
        console.error("Error marking modal shown:", err)
      );
      break;
    case "todayLearningTracked":
      markLearningTracked().catch((err) =>
        console.error("Error marking learning tracked:", err)
      );
      break;
    case "dailyCheckInData":
      console.log("dailyCheckInData should use attendance API");
      break;
    case "learnedDays":

      console.log("learnedDays is derived from learningActivity");
      break;
    default:
      console.warn(`Unknown key: ${key}`);
  }
}


function clearUserData() {
  clearCache();
  console.log("User data cache cleared");
}


window.getUserProgress = getUserProgress;
window.updateUserProgress = updateUserProgress;
window.getLearningActivity = getLearningActivity;
window.saveLearningActivity = saveLearningActivity;
window.getBestRecord = getBestRecord;
window.saveBestRecord = saveBestRecord;
window.getCurrentStreak = getCurrentStreak;
window.saveCurrentStreak = saveCurrentStreak;
window.getScheduleSettings = getScheduleSettings;
window.saveScheduleSettings = saveScheduleSettings;
window.getUserSettings = getUserSettings;
window.updateUserSettings = updateUserSettings;
window.getNotificationStatus = getNotificationStatus;
window.saveNotificationStatus = saveNotificationStatus;
window.isModalShownToday = isModalShownToday;
window.markModalShown = markModalShown;
window.isLearningTrackedToday = isLearningTrackedToday;
window.markLearningTracked = markLearningTracked;
window.getDailyCheckInData = getDailyCheckInData;
window.clearCache = clearCache;
window.refreshCache = refreshCache;

window.getUserItem = getUserItem;
window.setUserItem = setUserItem;
window.clearUserData = clearUserData;

console.log("API-based User Data Management loaded");
