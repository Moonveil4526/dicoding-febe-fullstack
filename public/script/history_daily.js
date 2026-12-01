// History Daily with Monthly Recap - USING API
let currentDate = new Date();
let userRegistrationDate = null; // Will be fetched from API

const monthNames = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

// Fetch user registration date from API
async function fetchUserRegistrationDate() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.log("No token found");
      return null;
    }

    const response = await fetch("/api/profile", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch user profile");
    }

    const data = await response.json();
    if (data.user && data.user.created_at) {
      const regDate = new Date(data.user.created_at);
      regDate.setHours(0, 0, 0, 0);
      return regDate;
    }
    return null;
  } catch (error) {
    console.error("Error fetching user registration date:", error);
    return null;
  }
}

// Fetch attendance data from API
async function fetchAttendanceData(month, year) {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.log("No token found");
      return [];
    }

    const response = await fetch(
      `/api/attendance/history?month=${
        month + 1
      }&year=${year}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch attendance data");
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error("Error fetching attendance:", error);
    return [];
  }
}

function getMonthlyStats(attendanceData, year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let checkedInDays = 0;
  let missedDays = 0;
  let notAvailableDays = 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Create a Set of checked-in dates for quick lookup
  const checkedDates = new Set(
    attendanceData.map((record) => {
      const d = new Date(record.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    dateObj.setHours(0, 0, 0, 0);

    if (dateObj > today) continue;

    // Skip days before user registration
    if (userRegistrationDate && dateObj < userRegistrationDate) {
      notAvailableDays++;
      continue;
    }

    if (checkedDates.has(dateObj.getTime())) {
      checkedInDays++;
    } else {
      missedDays++;
    }
  }

  const totalDays = checkedInDays + missedDays;
  const percentage =
    totalDays > 0 ? Math.round((checkedInDays / totalDays) * 100) : 0;

  return {
    checkedInDays,
    missedDays,
    notAvailableDays,
    totalDays,
    percentage,
  };
}

async function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  document.getElementById("currentMonth").textContent =
    monthNames[month] + " " + year;

  // Fetch user registration date if not already fetched
  if (!userRegistrationDate) {
    userRegistrationDate = await fetchUserRegistrationDate();
    console.log("User registration date:", userRegistrationDate);
  }

  // Fetch attendance data from API
  const attendanceData = await fetchAttendanceData(month, year);

  // Render monthly stats
  const stats = getMonthlyStats(attendanceData, year, month);
  const statsContainer = document.getElementById("monthlyStats");

  if (statsContainer) {
    statsContainer.innerHTML = `
      <div class="bg-gradient-to-r from-slate-800 to-slate-700 rounded-lg p-6 mb-6 text-white">
        <h3 class="text-lg font-semibold mb-4">Rekapan Bulan Ini</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="bg-white/10 rounded-lg p-4">
            <div class="text-3xl font-bold">${stats.checkedInDays}</div>
            <div class="text-sm opacity-80">Hari Check-in</div>
          </div>
          <div class="bg-white/10 rounded-lg p-4">
            <div class="text-3xl font-bold">${stats.missedDays}</div>
            <div class="text-sm opacity-80">Hari Terlewat</div>
          </div>
          <div class="bg-white/10 rounded-lg p-4">
            <div class="text-3xl font-bold">${stats.totalDays}</div>
            <div class="text-sm opacity-80">Total Hari</div>
          </div>
          <div class="bg-white/10 rounded-lg p-4">
            <div class="text-3xl font-bold">${stats.percentage}%</div>
            <div class="text-sm opacity-80">Konsistensi</div>
          </div>
        </div>
      </div>
    `;
  }

  const firstDay = new Date(year, month, 1).getDay();
  const adjusted = firstDay === 0 ? 6 : firstDay - 1;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const container = document.getElementById("calendarDays");
  container.innerHTML = "";

  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = adjusted - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    container.innerHTML += `<div class="h-24 md:h-40 p-1 md:p-2 border text-xs bg-gray-50 text-gray-400 select-none">${d}</div>`;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Create a Map of checked-in dates
  const checkedDatesMap = new Map();
  attendanceData.forEach((record) => {
    const d = new Date(record.date);
    d.setHours(0, 0, 0, 0);
    checkedDatesMap.set(d.getTime(), record);
  });

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    dateObj.setHours(0, 0, 0, 0);

    const isToday = dateObj.getTime() === today.getTime();
    // Use local date format to avoid UTC timezone shift
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const data = checkedDatesMap.get(dateObj.getTime());

    let badge = "";
    let clickAction = "";

    // Check if date is before user registration
    const isBeforeRegistration =
      userRegistrationDate && dateObj < userRegistrationDate;

    if (isBeforeRegistration) {
      badge = `<div class="absolute bottom-1 md:bottom-2 left-1/2 -translate-x-1/2 text-[10px] md:text-xs px-2 md:px-3 py-0.5 md:py-1 rounded-md bg-gray-200 text-gray-500 font-medium">—</div>`;
    } else if (data) {
      badge = `<div class="absolute bottom-1 md:bottom-2 left-1/2 -translate-x-1/2 text-[10px] md:text-xs px-2 md:px-3 py-0.5 md:py-1 rounded-md bg-green-100 text-green-600 font-medium"><span class="hidden sm:inline">Submitted</span><span class="sm:hidden">✓</span></div>`;
      clickAction = `onclick="showDetail('${dateKey}', '${data.check_in_time}')"`;
    } else if (dateObj < today) {
      badge = `<div class="absolute bottom-1 md:bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center justify-center px-2 md:px-4 py-0.5 md:py-1 rounded-md bg-red-100 text-red-500 text-[10px] md:text-xs whitespace-nowrap font-medium"><span class="hidden sm:inline">Not Submitted</span><span class="sm:hidden">✗</span></div>`;
    } else if (dateObj.getTime() === today.getTime()) {
      badge = `<div class="absolute bottom-1 md:bottom-2 left-1/2 -translate-x-1/2 text-[10px] md:text-xs px-2 md:px-3 py-0.5 md:py-1 rounded-md bg-blue-100 text-blue-600 font-medium"><span class="hidden sm:inline">Hari Ini</span><span class="sm:hidden">•</span></div>`;
    }

    const clickable =
      dateObj <= today && !isBeforeRegistration
        ? "cursor-pointer hover:bg-slate-50"
        : "";
    const notAvailableClass = isBeforeRegistration
      ? "bg-gray-50 opacity-60"
      : "";
    const todayClass = isToday ? "bg-slate-100 border-slate-400" : "";
    const futureClass = dateObj > today ? "opacity-40" : "";

    container.innerHTML += `
      <div class="h-24 md:h-40 p-1 md:p-2 border relative flex flex-col text-xs ${clickable} ${todayClass} ${notAvailableClass} ${futureClass} transition"
        ${clickAction}>
        <div class="text-gray-800 text-xs md:text-sm font-semibold">${d}</div>
        ${badge}
      </div>
    `;
  }

  const remainder = container.children.length % 7;
  if (remainder !== 0) {
    const fill = 7 - remainder;
    for (let i = 1; i <= fill; i++) {
      container.innerHTML += `<div class="h-24 md:h-40 p-1 md:p-2 text-xs border bg-gray-50 text-gray-400 select-none">${i}</div>`;
    }
  }
}

function showDetail(dateKey, checkInTime) {
  // Parse date in local timezone to avoid timezone shift
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  
  const dateStr = date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Show custom notification instead of alert
  const notification = document.createElement("div");
  notification.className =
    "fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4";
  notification.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
      <div class="flex items-start gap-4 mb-4">
        <div class="flex-shrink-0 w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
          <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <div class="flex-1">
          <h3 class="text-lg font-bold text-slate-900 mb-1">Check-in pada ${dateStr}</h3>
          <div class="space-y-1 text-sm text-slate-600">
            <p><span class="font-semibold">Status:</span> Sudah check-in</p>
            <p><span class="font-semibold">Waktu:</span> ${
              checkInTime || "N/A"
            }</p>
          </div>
        </div>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" class="w-full px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg transition-colors">
        OK
      </button>
    </div>
  `;
  document.body.appendChild(notification);

  notification.onclick = (e) => {
    if (e.target === notification) {
      notification.remove();
    }
  };
}

document.getElementById("prevMonth").onclick = () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
};

document.getElementById("nextMonth").onclick = () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
};

function handleLogout() {
  const modal = document.createElement("div");
  modal.className =
    "fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4";
  modal.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform animate-scale-in">
      <div class="flex items-center gap-3 mb-4">
        <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
          <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
        </div>
        <h3 class="text-xl font-bold text-slate-900">Konfirmasi Logout</h3>
      </div>
      <p class="text-slate-600 mb-6">Apakah Anda yakin ingin keluar dari akun Anda?</p>
      <div class="flex gap-3">
        <button id="cancelLogoutBtn" class="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition">
          Batal
        </button>
        <button id="confirmLogoutBtn" class="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold rounded-lg hover:from-red-700 hover:to-red-800 transition shadow-lg">
          Ya, Logout
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  document.getElementById("cancelLogoutBtn").onclick = () => {
    modal.remove();
  };

  document.getElementById("confirmLogoutBtn").onclick = () => {
    modal.remove();

    // Show loading spinner
    const spinner = document.createElement("div");
    spinner.className =
      "fixed inset-0 bg-black/50 z-50 flex items-center justify-center";
    spinner.innerHTML = `
      <div class="bg-white rounded-2xl p-6 shadow-2xl">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p class="text-lg font-semibold text-slate-900">Logging out...</p>
        </div>
      </div>
    `;
    document.body.appendChild(spinner);

    // Clear auth data
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userPhone");
    localStorage.removeItem("userProfilePicture");
    localStorage.removeItem("user");

    setTimeout(() => {
      window.location.href = "../login.html";
    }, 800);
  };
}

const logoutStyle = document.createElement("style");
logoutStyle.textContent = `
  @keyframes scale-in {
    from {
      transform: scale(0.9);
      opacity: 0;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }
  
  @keyframes slide-in {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  .animate-scale-in {
    animation: scale-in 0.3s ease-out;
  }
  
  .animate-slide-in {
    animation: slide-in 0.3s ease-out;
  }
`;
document.head.appendChild(logoutStyle);

// Init
renderCalendar();
