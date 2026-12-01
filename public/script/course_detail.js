document.addEventListener("DOMContentLoaded", async () => {
  // 1. Ambil ID dari URL Browser (misal: course_detail.html?id=14)
  const urlParams = new URLSearchParams(window.location.search);
  const courseId = urlParams.get("id");

  if (!courseId) {
    alert("ID Kursus tidak ditemukan!");
    window.location.href = "../overview/my_course.html";
    return;
  }

  console.log("🚀 Memuat detail kursus ID:", courseId);
  await loadCourseDetail(courseId);
  
  // 2. UPDATE STREAK SAAT BUKA COURSE_DETAIL (inilah satu-satunya cara streak nyala)
  await updateStreakOnCourseOpen();
  
  // 3. Tampilkan popup streak
  await updateAndShowStreak();
  
  // 4. Mulai tracking waktu belajar
  if (window.LearningTimeTracker) {
    window.learningTracker = new LearningTimeTracker(courseId);
  }
});

// ===== UPDATE STREAK SAAT BUKA COURSE_DETAIL (Streak Nyala Di Sini!) =====
// Ini adalah SATU-SATUNYA cara streak bisa terupdate
async function updateStreakOnCourseOpen() {
  const token = localStorage.getItem("token");
  if (!token) {
    console.error('❌ No token found');
    return;
  }

  try {
    console.log('🔥 UPDATING STREAK - User membuka course_detail...');
    
    // Panggil endpoint untuk update streak (akan dibuat di backend)
    const response = await fetch('/api/user/update-streak-on-course', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      console.error('❌ Failed to update streak:', response.status);
      return;
    }

    const result = await response.json();
    console.log('✅ Streak updated successfully:', result);
    console.log(`🔥 Current streak: ${result.data.streak} days`);
    console.log(`📊 learnedDays:`, result.data.learnedDays);

  } catch (error) {
    console.error('❌ Error updating streak:', error);
  }
}
// ===== END UPDATE STREAK =====

async function loadCourseDetail(courseId) {
  const token = localStorage.getItem("token");
  
  if (!token) {
    alert("Silakan login terlebih dahulu.");
    window.location.href = "../login.html";
    return;
  }

  try {
    // Request ke Backend
    const response = await fetch(`/api/courses/${courseId}`, {
      headers: { "Authorization": `Bearer ${token}` }
    });

    const result = await response.json();
    console.log("📦 Data Detail Diterima:", result);

    if (result.success) {
      const course = result.data;
      
      // A. Isi Header Kursus
      document.getElementById("courseTitle").textContent = course.title;
      document.getElementById("courseDescription").innerHTML = course.description || "Deskripsi tidak tersedia."; // Pakai innerHTML karena mungkin ada tag <p>
      
      // Icon
      const imgEl = document.getElementById("courseIcon");
      imgEl.src = "/assets/iconmodul2.svg";
      imgEl.classList.remove("opacity-50");

      // Level Badge
      const levelEl = document.getElementById("courseLevel");
      let levelText = 'Beginner';
      if (course.difficulty >= 20) levelText = 'Intermediate';
      if (course.difficulty >= 30) levelText = 'Advanced';
      levelEl.textContent = levelText;
      
      // B. Render Daftar Modul (Accordion)
      renderModules(course.modules);
    } else {
      alert("Gagal memuat kursus: " + result.message);
    }

  } catch (error) {
    console.error("Error:", error);
    document.getElementById("moduleContainer").innerHTML = `<p class="text-red-500 text-center">Terjadi kesalahan koneksi.</p>`;
  }
}

function renderModules(modules) {
  const container = document.getElementById("moduleContainer");
  container.innerHTML = ""; // Bersihkan loading

  if (!modules || modules.length === 0) {
    container.innerHTML = `
      <div class="text-center py-10 bg-white rounded-lg border border-dashed border-gray-300">
        <p class="text-gray-500">Belum ada materi untuk kursus ini.</p>
      </div>
    `;
    return;
  }

  // Simpan total modules untuk tracking progress
  window.totalModules = modules.length;

  modules.forEach((modul, index) => {
    // HTML Accordion
    const html = `
      <div class="border border-gray-200 rounded-lg bg-white overflow-hidden transition hover:shadow-sm">
        <button class="w-full flex items-center justify-between p-5 text-left bg-white hover:bg-gray-50 focus:outline-none" onclick="toggleAccordion(this, ${index + 1})">
          <div class="flex items-center gap-4">
            <span class="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">
              ${index + 1}
            </span>
            <span class="font-medium text-gray-800 text-lg">${modul.title}</span>
          </div>
          <svg class="w-5 h-5 text-gray-400 transform transition-transform duration-200 accordion-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        
        <div class="hidden border-t border-gray-100 bg-gray-50 p-6 text-gray-700 prose max-w-none">
          ${modul.content || "<p class='italic text-gray-500'>Konten belum tersedia.</p>"}
        </div>
      </div>
    `;
    container.innerHTML += html;
  });
}

// Fungsi Accordion Global dengan tracking
window.toggleAccordion = async function(btn, moduleNumber) {
  // Cari div konten (elemen setelah button)
  const content = btn.nextElementSibling;
  const icon = btn.querySelector(".accordion-icon");
  
  // Toggle class hidden
  const isOpening = content.classList.contains("hidden");
  
  if (isOpening) {
    content.classList.remove("hidden");
    icon.classList.add("rotate-180"); // Putar panah
    
    // Track module yang dibuka
    await trackModuleRead(moduleNumber);
  } else {
    content.classList.add("hidden");
    icon.classList.remove("rotate-180");
  }
};

// Fungsi untuk track module yang dibaca
async function trackModuleRead(moduleNumber) {
  const token = localStorage.getItem("token");
  if (!token) return;

  const urlParams = new URLSearchParams(window.location.search);
  const courseId = urlParams.get("id");
  
  if (!courseId) return;

  try {
    const response = await fetch('/api/course-progress/track', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        course_id: parseInt(courseId),
        module_number: moduleNumber,
        total_modules: window.totalModules || 0
      })
    });

    const result = await response.json();
    
    if (result.success) {
      console.log(`✅ Module ${moduleNumber} tracked! Progress: ${result.data.progress_percent}%`);
      console.log(`📚 Modules read:`, result.data.modules_read);
    }
  } catch (error) {
    console.error('Error tracking module:', error);
  }
}

// Fungsi untuk Menampilkan Popup Streak (TIDAK auto check-in)
// Check-in harus dilakukan manual oleh user di History Daily
async function updateAndShowStreak() {
  const token = localStorage.getItem("token");
  if (!token) {
    console.error('❌ No token found');
    return;
  }

  try {
    console.log('🚀 Menampilkan streak popup (tanpa check-in otomatis)...');
    
    // TIDAK ADA AUTO CHECK-IN!
    // User harus check-in manual di History Daily page
    
    // 1. Get streak data dari database (data saat ini, tidak diubah)
    console.log('🔥 Fetching current streak data from database...');
    const getResponse = await fetch('/api/user/progress', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!getResponse.ok) {
      console.error('❌ Failed to get progress:', getResponse.status);
      // Tampilkan popup dengan streak 0 jika gagal
      showStreakPopup(0, { learnedCount: 0, selectedDaysCount: 0 });
      return;
    }
    
    const result = await getResponse.json();
    console.log('📦 Progress result from database:', result);
    
    if (result.success && result.data) {
      const streak = result.data.streak || 0; // Streak dari database (tidak diubah)
      const lastActive = result.data.last_active_date;
      
      console.log('🔥 Current streak from database (READ-ONLY):', streak, '| Last active:', lastActive);
      
      // 2. Get progress days (X dari Y hari) - dari database
      console.log('📅 Getting progress days from database...');
      const progressData = await getProgressDays();
      console.log('📊 Progress data:', progressData);
      
      // 3. Refresh learnedDays dari database untuk popup (READ-ONLY)
      console.log('🔄 Refreshing learnedDays from database (READ-ONLY)...');
      await refreshLearnedDaysFromDB();
      console.log('✅ LearnedDays from database:', window.learnedDaysGlobal);
      
      // Use Indonesia timezone (WIB = UTC+7) for today check
      const nowUTC = new Date();
      const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
      console.log('🔍 Today is day:', indonesiaTime.getDay(), '(0=Sun, 1=Mon, ..., 6=Sat) - Indonesia Time');
      
      // Debug: check which days are true
      if (window.learnedDaysGlobal) {
        window.learnedDaysGlobal.forEach((day, index) => {
          const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          console.log(`  ${dayNames[index]}: ${day}`);
        });
      }
      
      // 4. Tampilkan popup streak dengan data dari database (READ-ONLY, tidak mengubah apapun)
      console.log('🎉 Showing popup with current streak from database...');
      showStreakPopup(streak, progressData);
      
      console.log('ℹ️ Untuk update streak, user harus check-in manual di History Daily page');
      
      // 5. Update cache jika tersedia (untuk refresh display saja)
      if (window.refreshCache) {
        console.log('🔄 Refreshing cache for display sync...');
        await window.refreshCache();
        console.log('✅ Cache refreshed');
      }
    }
  } catch (error) {
    console.error('❌ Error updating streak:', error);
  }
}

// Force refresh learnedDays dari database
async function refreshLearnedDaysFromDB() {
  try {
    // Clear cache untuk force refresh
    if (window.clearUserData) {
      // Hanya clear cache, bukan localStorage
      progressCache = null;
    }
    
    // Get fresh data
    if (window.getLearningActivity) {
      const learningData = await window.getLearningActivity(false); // false = no cache
      if (learningData && learningData.learnedDays && Array.isArray(learningData.learnedDays)) {
        window.learnedDaysGlobal = [...learningData.learnedDays];
        console.log('🔄 LearnedDays refreshed from DB:', window.learnedDaysGlobal);
        return window.learnedDaysGlobal;
      }
    }
  } catch (error) {
    console.error('Error refreshing learnedDays:', error);
  }
  return [false, false, false, false, false, false, false];
}

// Fungsi untuk mendapatkan data progress "X dari Y hari"
async function getProgressDays() {
  const token = localStorage.getItem("token");
  if (!token) return { learnedCount: 0, selectedDaysCount: 0 };

  try {
    // Get schedule data
    const scheduleResponse = await fetch("/api/user/schedule-status", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!scheduleResponse.ok) {
      return { learnedCount: 0, selectedDaysCount: 0 };
    }

    const scheduleResult = await scheduleResponse.json();
    let selectedDaysCount = 0;

    if (scheduleResult.success && scheduleResult.data && scheduleResult.data.selected_days) {
      const selectedDaysStr = scheduleResult.data.selected_days;

      if (typeof selectedDaysStr === "string" && selectedDaysStr !== "0" && selectedDaysStr.trim().length > 0) {
        const scheduledDays = selectedDaysStr
          .split(",")
          .map((d) => parseInt(d))
          .filter((d) => d > 0 && !isNaN(d));
        selectedDaysCount = scheduledDays.length;
      }
    }

    // Get learned days from API
    let learnedCount = 0;
    let learnedDays = [false, false, false, false, false, false, false];
    
    if (window.getLearningActivity) {
      const learningData = await window.getLearningActivity();
      if (learningData && learningData.learnedDays && Array.isArray(learningData.learnedDays)) {
        learnedDays = [...learningData.learnedDays];
        learnedCount = learnedDays.filter((day) => day === true).length;
        
        // Save to global variable for icon rendering
        window.learnedDaysGlobal = learnedDays;
      }
    }

    console.log(`📊 Progress: ${learnedCount} dari ${selectedDaysCount} hari`, learnedDays);
    return { learnedCount, selectedDaysCount };
    
  } catch (error) {
    console.error('Error getting progress days:', error);
    return { learnedCount: 0, selectedDaysCount: 0 };
  }
}

function showStreakPopup(streak, progressData = { learnedCount: 0, selectedDaysCount: 0 }) {
  // Buat popup overlay
  const popup = document.createElement("div");
  popup.className = "fixed bottom-4 right-4 z-50 animate-slide-up";
  
  const { learnedCount, selectedDaysCount } = progressData;
  
  const message = selectedDaysCount === 0
    ? "Mulai streak belajarmu hari ini!"
    : `Konsistensi adalah kunci! Teruskan semangat belajarmu selama ${selectedDaysCount} hari ke depan`;
  
  popup.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 max-w-sm relative">
      <button onclick="this.parentElement.parentElement.remove()" class="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
      
      <div class="mb-4">
        <h3 class="font-bold text-gray-900 text-lg mb-3">Minggu ini</h3>
        <p class="text-gray-600 text-sm">${message}</p>
      </div>
      
      <div class="flex justify-center gap-4 mb-4">
        ${generateStreakCalendar(learnedCount)}
      </div>
      
      <div class="text-right">
        <span class="text-2xl font-bold text-slate-900">${learnedCount}</span>
        <span class="text-gray-600 text-sm ml-1">dari ${selectedDaysCount} hari</span>
      </div>
    </div>
  `;
  
  document.body.appendChild(popup);
  
  // Auto close setelah 10 detik
  setTimeout(() => {
    if (popup.parentElement) {
      popup.remove();
    }
  }, 10000);
}

function generateStreakCalendar(learnedCount) {
  const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const icons = {
    learned: '../assets/api-merah.svg',   // Icon api merah - sudah belajar (streak nyala)
    today: '../assets/api-today.svg',     // Icon api today - hari ini (belum belajar)
    inactive: '../assets/api-abu.svg'     // Icon api abu-abu - belum belajar
  };
  
  let html = '';
  // Use Indonesia timezone (WIB = UTC+7)
  const nowUTC = new Date();
  const indonesiaTime = new Date(nowUTC.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
  const today = new Date(indonesiaTime.getFullYear(), indonesiaTime.getMonth(), indonesiaTime.getDate());
  const currentDay = today.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  
  console.log('🗓️ Generating calendar... Current day:', currentDay, '(0=Sun, 1=Mon)');
  console.log('📊 learnedDaysGlobal:', window.learnedDaysGlobal);
  
  // Array mapping: index 0 = Monday, index 6 = Sunday
  // learnedDays from DB: [Sun, Mon, Tue, Wed, Thu, Fri, Sat]
  // We need to display: [Mon, Tue, Wed, Thu, Fri, Sat, Sun]
  
  for (let i = 0; i < 7; i++) {
    const displayDay = i; // 0=Mon, 1=Tue, ..., 6=Sun
    
    // Convert display order to JS day number
    // Mon=1, Tue=2, ..., Sat=6, Sun=0
    const jsDayNum = displayDay === 6 ? 0 : displayDay + 1;
    
    const isToday = jsDayNum === currentDay;
    
    // Check if this day is learned (from learnedDays array fetched from DB)
    let isLearned = false;
    if (window.learnedDaysGlobal && Array.isArray(window.learnedDaysGlobal)) {
      isLearned = window.learnedDaysGlobal[jsDayNum] === true;
    }
    
    // Determine icon based on state
    let iconSrc = icons.inactive;
    if (isLearned) {
      // Jika sudah belajar (streak nyala) → api merah
      iconSrc = icons.learned;
    } else if (isToday) {
      // Jika hari ini tapi belum belajar → api today (orange)
      iconSrc = icons.today;
    }
    // Else: hari lain yang belum belajar → api abu
    
    console.log(`  Day ${i} (${days[i]}, jsDayNum=${jsDayNum}): isToday=${isToday}, isLearned=${isLearned}, icon=${iconSrc.includes('merah') ? 'RED' : iconSrc.includes('today') ? 'ORANGE' : 'GRAY'}`);
    
    html += `
      <div class="flex flex-col items-center gap-1">
        <img src="${iconSrc}" alt="${days[i]}" class="w-8 h-8" />
        <span class="text-xs text-gray-500">${days[i]}</span>
      </div>
    `;
  }
  
  return html;
}

// Hapus fungsi lama yang tidak dipakai
// function loadStreak() { ... }
// function renderStreakCalendar() { ... }